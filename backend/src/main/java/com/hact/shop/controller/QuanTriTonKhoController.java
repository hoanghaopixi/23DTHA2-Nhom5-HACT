package com.hact.shop.controller;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.LichSuTonKho;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.LichSuTonKhoRepository;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/quan-tri/ton-kho")
@Tag(name = "Quản trị Tồn kho theo SKU (YC05)")
public class QuanTriTonKhoController {
    private final BienTheSanPhamRepository bienTheRepository;
    private final LichSuTonKhoRepository lichSuRepository;
    private final SessionService sessionService;

    public QuanTriTonKhoController(
            BienTheSanPhamRepository bienTheRepository,
            LichSuTonKhoRepository lichSuRepository,
            SessionService sessionService) {
        this.bienTheRepository = bienTheRepository;
        this.lichSuRepository = lichSuRepository;
        this.sessionService = sessionService;
    }

    private Optional<NguoiDung> resolveStaffOrAdmin(String auth) {
        Optional<NguoiDung> u = sessionService.resolveUser(auth);
        if (u.isPresent() && sessionService.hasRole(u.get(), "QUAN_TRI", "NHAN_VIEN")) {
            return u;
        }
        return Optional.empty();
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAll(@RequestHeader(value = "Authorization", required = false) String auth) {
        if (resolveStaffOrAdmin(auth).isEmpty()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Không có quyền xem tồn kho."));
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        for (BienTheSanPham bt : bienTheRepository.findAll()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("mabienthe", bt.getMabienthe());
            m.put("masku", bt.getMasku());
            m.put("tensanpham", bt.getSanpham() != null ? bt.getSanpham().getTensanpham() : "");
            m.put("mausac", bt.getMausac());
            m.put("kichco", bt.getKichco());
            m.put("giaban", bt.getGiaban());
            m.put("soluongton", bt.getSoluongton());
            m.put("nguongcanhbao", bt.getNguongcanhbao());
            String canhBao = bt.getSoluongton() <= 0
                    ? "HET_HANG"
                    : bt.getSoluongton() <= bt.getNguongcanhbao() ? "SAP_HET" : "DU_HANG";
            m.put("canhBao", canhBao);
            rows.add(m);
        }
        return ResponseEntity.ok(Map.of(
                "danhSachSku", rows,
                "lichSu", lichSuRepository.findTop30ByOrderByThoigianDesc()
        ));
    }

    // HN5-1168: Truy vấn cảnh báo tồn kho (chỉ lọc các SKU sắp hết hoặc hết hàng)
    @GetMapping("/canh-bao")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getLowStockAlerts(@RequestHeader(value = "Authorization", required = false) String auth) {
        if (resolveStaffOrAdmin(auth).isEmpty()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Không có quyền xem cảnh báo tồn kho."));
        }
        List<Map<String, Object>> alerts = new ArrayList<>();
        int hetHang = 0;
        int sapHet = 0;
        List<BienTheSanPham> sorted = new ArrayList<>(bienTheRepository.findAll());
        sorted.sort(Comparator.comparingInt(BienTheSanPham::getSoluongton));
        for (BienTheSanPham bt : sorted) {
            int ton = bt.getSoluongton() == null ? 0 : bt.getSoluongton();
            int nguong = bt.getNguongcanhbao() == null ? 2 : bt.getNguongcanhbao();
            if (ton <= nguong) {
                String muc = ton <= 0 ? "HET_HANG" : "SAP_HET";
                if ("HET_HANG".equals(muc)) hetHang++; else sapHet++;
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("mabienthe", bt.getMabienthe());
                m.put("masku", bt.getMasku());
                m.put("tensanpham", bt.getSanpham() != null ? bt.getSanpham().getTensanpham() : "");
                m.put("mausac", bt.getMausac());
                m.put("kichco", bt.getKichco());
                m.put("soluongton", ton);
                m.put("nguongcanhbao", nguong);
                m.put("canhBao", muc);
                alerts.add(m);
            }
        }
        return ResponseEntity.ok(Map.of(
                "tongHetHang", hetHang,
                "tongSapHet", sapHet,
                "danhSachCanhBao", alerts
        ));
    }

    // HN5-1256: Khóa dòng SKU trong transaction để các lần điều chỉnh đồng thời không ghi đè nhau
    @PatchMapping("/{mabienthe}")
    @Transactional
    public ResponseEntity<?> adjustStock(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long mabienthe,
            @RequestBody Map<String, Object> body) {
        Optional<NguoiDung> actorOpt = resolveStaffOrAdmin(auth);
        if (actorOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Không có quyền điều chỉnh tồn kho."));
        }

        Optional<BienTheSanPham> opt = bienTheRepository.findByIdForUpdate(mabienthe);
        if (opt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy SKU."));

        int delta = Integer.parseInt(String.valueOf(body.getOrDefault("thayDoi", "0")).trim());
        if (delta == 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Số lượng thay đổi tồn kho phải khác 0."));
        }
        String ghichu = String.valueOf(body.getOrDefault("ghichu", "Điều chỉnh tồn kho thủ công"));
        BienTheSanPham bt = opt.get();
        int before = bt.getSoluongton();
        int after = before + delta;

        if (after < 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Không thể điều chỉnh tồn kho xuống số âm."));
        }

        bt.setSoluongton(after);
        // HN5-1257: Biến thể Ngừng bán giữ nguyên trạng thái khi điều chỉnh tồn
        if (!"NGUNG_BAN".equalsIgnoreCase(bt.getTrangthai())) {
            bt.setTrangthai(after > 0 ? "DANG_BAN" : "HET_HANG");
        }
        bienTheRepository.save(bt);

        LichSuTonKho ls = new LichSuTonKho();
        ls.setMabienthe(bt.getMabienthe());
        ls.setLoai("DIEU_CHINH_TAY");
        ls.setSoluongthaydoi(delta);
        ls.setTontruoc(before);
        ls.setTonsau(after);
        ls.setNguoilam(actorOpt.get().getHoten());
        ls.setGhichu(ghichu);
        lichSuRepository.save(ls);

        return ResponseEntity.ok(Map.of("message", "Đã cập nhật tồn kho " + bt.getMasku() + ": " + before + " → " + after, "tonsau", after));
    }
}
