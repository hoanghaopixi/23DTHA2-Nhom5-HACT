package com.hact.shop.service;

import com.hact.shop.exception.GlobalExceptionHandler;
import org.springframework.dao.DataIntegrityViolationException;
import org.slf4j.LoggerFactory;
import org.slf4j.Logger;
import com.hact.shop.dto.DongNhapDonCsvDto;
import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.ChiTietDonHang;
import com.hact.shop.entity.DonHang;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.exception.NghiepVuException;
import com.hact.shop.repository.BienTheSanPhamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.util.*;

// HN5-1076: Nhập đơn hàng đa kênh theo lô từ tệp Excel / CSV (Partial Import từng dòng độc lập & trừ tồn kho tức thời)
@Service
public class NhapDonHangCsvService {
    private static final Logger log = LoggerFactory.getLogger(NhapDonHangCsvService.class);

    private final BoDocTepDonHangCsvService boDocCsvService;
    private final ChongTrungDonNgoaiService chongTrungService;
    private final BienTheSanPhamRepository bienTheRepository;
    private final MaDonHangService maDonHangService;
    private final TonKhoDonHangCoordinator tonKhoCoordinator;
    private final SessionService sessionService;
    private final TransactionTemplate rowTxTemplate;

    public NhapDonHangCsvService(
            BoDocTepDonHangCsvService boDocCsvService,
            ChongTrungDonNgoaiService chongTrungService,
            BienTheSanPhamRepository bienTheRepository,
            MaDonHangService maDonHangService,
            TonKhoDonHangCoordinator tonKhoCoordinator,
            SessionService sessionService,
            PlatformTransactionManager txManager) {
        this.boDocCsvService = boDocCsvService;
        this.chongTrungService = chongTrungService;
        this.bienTheRepository = bienTheRepository;
        this.maDonHangService = maDonHangService;
        this.tonKhoCoordinator = tonKhoCoordinator;
        this.sessionService = sessionService;
        this.rowTxTemplate = new TransactionTemplate(txManager);
        this.rowTxTemplate.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public Map<String, Object> importCsvOrders(String authHeader, String csvText) {
        NguoiDung actor = sessionService.resolveUser(authHeader)
                .orElseThrow(() -> NghiepVuException.unauthorized("Vui lòng đăng nhập cổng quản trị."));
        if (!sessionService.hasRole(actor, "QUAN_TRI", "NHAN_VIEN")) {
            throw NghiepVuException.forbidden("Chỉ Nhân viên và Quản trị viên được phép nhập đơn hàng từ tệp CSV.");
        }
        List<DongNhapDonCsvDto> parsedRows = boDocCsvService.parseAndValidateSyntax(csvText);

        Set<String> seenBatchKeys = new HashSet<>();
        List<Map<String, Object>> ketQua = new ArrayList<>(parsedRows.size());
        int soThanhCong = 0;
        int soLoi = 0;

        for (DongNhapDonCsvDto row : parsedRows) {
            Map<String, Object> rowResult = processSingleRowInTransaction(row, actor, seenBatchKeys);
            ketQua.add(rowResult);
            if (Boolean.TRUE.equals(rowResult.get("thanhCong"))) {
                soThanhCong++;
            } else {
                soLoi++;
            }
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("tongDong", parsedRows.size());
        response.put("soThanhCong", soThanhCong);
        response.put("soLoi", soLoi);
        response.put("message", String.format(
                "Đã xử lý %d dòng CSV: %d dòng nhập thành công, %d dòng lỗi.",
                parsedRows.size(), soThanhCong, soLoi));
        response.put("ketQua", ketQua);
        return response;
    }

    private Map<String, Object> processSingleRowInTransaction(
            DongNhapDonCsvDto row,
            NguoiDung actor,
            Set<String> seenBatchKeys) {
        try {
            return rowTxTemplate.execute(status -> {
                List<String> issues = new ArrayList<>(row.getParseErrors());

                // Kiểm tra trùng mã đơn ngoài trong tệp và trong CSDL (HN5-1179: ERR-08, ERR-07)
                chongTrungService.checkDuplicateForCsvRow(
                        row.getNguonban(), row.getMadonngoai(), seenBatchKeys
                ).ifPresent(issues::add);

                // Kiểm tra SKU và khóa dòng tồn kho để trừ kho an toàn (ERR-04, ERR-05)
                BienTheSanPham bt = null;
                if (row.getMasku() != null && !row.getMasku().isBlank()) {
                    Optional<BienTheSanPham> btOpt = bienTheRepository.findByMaskuForUpdate(row.getMasku());
                    if (btOpt.isEmpty()) {
                        issues.add("Không tìm thấy mã SKU \"" + row.getMasku() + "\" trong hệ thống");
                    } else {
                        bt = btOpt.get();
                        if ("NGUNG_BAN".equalsIgnoreCase(bt.getTrangthai())
                                || (bt.getSanpham() != null && "NGUNG_BAN".equalsIgnoreCase(bt.getSanpham().getTrangthai()))) {
                            issues.add("Biến thể SKU " + bt.getMasku() + " hiện đã ngừng kinh doanh");
                        } else {
                            int stock = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
                            int requested = row.getSoluong() == null ? 1 : row.getSoluong();
                            if (stock <= 0 || stock < requested) {
                                issues.add("SKU " + bt.getMasku() + " chỉ còn " + stock + " chiếc trong kho");
                            }
                        }
                    }
                }

                BigDecimal unitPrice = (bt != null && bt.getGiaban() != null) ? bt.getGiaban() : BigDecimal.ZERO;
                int qty = row.getSoluong() != null ? row.getSoluong() : 0;
                BigDecimal tamtinh = unitPrice.multiply(BigDecimal.valueOf(Math.max(0, qty)));
                BigDecimal tiengiam = BigDecimal.ZERO;
                BigDecimal tongtien = tamtinh;

                if (bt != null && row.getSoluong() != null && row.getTongtienOverride() != null) {
                    if (row.getTongtienOverride().compareTo(tamtinh) > 0) {
                        issues.add("Tổng tiền vượt quá tạm tính theo giá SKU");
                    } else {
                        tongtien = row.getTongtienOverride();
                        tiengiam = tamtinh.subtract(tongtien);
                    }
                } else if (row.getTongtienOverride() != null) {
                    tongtien = row.getTongtienOverride();
                }

                if (!issues.isEmpty()) {
                    status.setRollbackOnly();
                    return buildRowOutcome(row, "", tongtien, false, String.join("; ", issues));
                }

                DonHang dh = new DonHang();
                dh.setTenkhachhang(row.getTenkhachhang());
                dh.setSodienthoai(row.getSodienthoai().isEmpty() ? null : row.getSodienthoai());
                dh.setDiachigiaohang(row.getDiachigiaohang());
                dh.setNguonban(row.getNguonban());
                dh.setCachghinhan("EXCEL_CSV");
                dh.setMadonngoai(row.getMadonngoai().isEmpty() ? null : row.getMadonngoai());
                dh.setTamtinh(tamtinh);
                dh.setTiengiam(tiengiam);
                dh.setTongtien(tongtien);

                // Đơn tại cửa hàng đã thanh toán chuyển thẳng Đã xác nhận; các kênh khác chờ đóng gói
                String initialStatus = ("TAI_CUA_HANG".equals(row.getNguonban())
                        && "DA_THANH_TOAN".equals(row.getTrangthaithanhtoan()))
                        ? "DA_XAC_NHAN"
                        : "CHO_XAC_NHAN";
                dh.setTrangthaidon(initialStatus);
                dh.setTrangthaithanhtoan(row.getTrangthaithanhtoan());
                dh.setDahoanton(false);
                dh.setGhichu(row.getGhichu().isEmpty() ? null : row.getGhichu());

                ChiTietDonHang ct = new ChiTietDonHang();
                ct.setDonhang(dh);
                ct.setMabienthe(bt.getMabienthe());
                ct.setTensanpham(bt.getSanpham() != null ? bt.getSanpham().getTensanpham() : bt.getMasku());
                ct.setMasku(bt.getMasku());
                ct.setMausac(bt.getMausac());
                ct.setKichco(bt.getKichco());
                ct.setSoluong(qty);
                ct.setDongia(unitPrice);
                ct.setThanhtien(tamtinh);
                dh.getChitiet().add(ct);

                DonHang saved = maDonHangService.saveWithNewCode(dh);

                // Theo đặc tả HN5-1177 mục 3.4: trừ tồn kho và ghi nhật ký TRU_DON_HANG ngay cho đơn CSV hợp lệ
                tonKhoCoordinator.ensureDeducted(
                        saved,
                        actor.getHoten(),
                        "Trừ tồn kho từ nhập đơn CSV (" + saved.getMadon() + ")"
                );

                return buildRowOutcome(row, saved.getMadon(), tongtien, true, "Nhập thành công");
            });
        } catch (Exception ex) {
            BigDecimal fallbackTotal = row.getTongtienOverride() != null ? row.getTongtienOverride() : BigDecimal.ZERO;
            return buildRowOutcome(row, "", fallbackTotal, false,
                    describeRowFailure(row, ex));
        }
    }

    // HN5-1260: Chỉ trả thông báo nghiệp vụ, chi tiết kỹ thuật (câu SQL...) ghi vào log
    private String describeRowFailure(DongNhapDonCsvDto row, Exception ex) {
        if (ex instanceof NghiepVuException) return ex.getMessage();
        log.warn("Không thể nhập dòng CSV {}", row.getDong(), ex);
        if (ex instanceof DataIntegrityViolationException dive) {
            return GlobalExceptionHandler.describeTooLong(dive)
                    .orElse("Dữ liệu bị trùng lặp hoặc không hợp lệ");
        }
        return "Không thể ghi nhận dòng đơn hàng, vui lòng thử lại";
    }

    private Map<String, Object> buildRowOutcome(
            DongNhapDonCsvDto row,
            String madon,
            BigDecimal tongtien,
            boolean thanhCong,
            String lydo) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("dong", row.getDong());
        item.put("madon", madon);
        item.put("madonngoai", row.getMadonngoai());
        item.put("nguonban", !row.getNguonban().isEmpty() ? row.getNguonban() : row.getNguonbanRaw());
        item.put("tenkhachhang", row.getTenkhachhang());
        item.put("masku", row.getMasku());
        item.put("soluong", row.getSoluong() != null ? row.getSoluong() : row.getSoluongRaw());
        item.put("tongtien", tongtien);
        item.put("thanhCong", thanhCong);
        item.put("status", thanhCong ? "SUCCESS" : "FAILED");
        item.put("lydo", lydo);
        return item;
    }
}
