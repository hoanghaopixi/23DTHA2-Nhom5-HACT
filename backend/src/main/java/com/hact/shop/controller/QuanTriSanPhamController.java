package com.hact.shop.controller;

import com.hact.shop.entity.BienTheSanPham;
import com.hact.shop.entity.DanhMuc;
import com.hact.shop.entity.NguoiDung;
import com.hact.shop.entity.SanPham;
import com.hact.shop.repository.BienTheSanPhamRepository;
import com.hact.shop.repository.ChiTietDonHangRepository;
import com.hact.shop.repository.DanhMucRepository;
import com.hact.shop.repository.SanPhamRepository;
import com.hact.shop.repository.HoiThoaiChatbotRepository;
import com.hact.shop.service.SessionService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/quan-tri/san-pham")
@Tag(name = "Quản trị Sản phẩm & Biến thể SKU (YC06)")
public class QuanTriSanPhamController {
    private final SanPhamRepository sanPhamRepository;
    private final BienTheSanPhamRepository bienTheRepository;
    private final DanhMucRepository danhMucRepository;
    private final ChiTietDonHangRepository chiTietDonHangRepository;
    private final HoiThoaiChatbotRepository hoiThoaiRepository;
    private final SessionService sessionService;

    public QuanTriSanPhamController(
            SanPhamRepository sanPhamRepository,
            BienTheSanPhamRepository bienTheRepository,
            DanhMucRepository danhMucRepository,
            ChiTietDonHangRepository chiTietDonHangRepository,
            HoiThoaiChatbotRepository hoiThoaiRepository,
            SessionService sessionService) {
        this.sanPhamRepository = sanPhamRepository;
        this.bienTheRepository = bienTheRepository;
        this.danhMucRepository = danhMucRepository;
        this.chiTietDonHangRepository = chiTietDonHangRepository;
        this.hoiThoaiRepository = hoiThoaiRepository;
        this.sessionService = sessionService;
    }

    private ResponseEntity<?> requireAdmin(String auth) {
        Optional<NguoiDung> u = sessionService.resolveUser(auth);
        if (u.isEmpty()) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Vui lòng đăng nhập."));
        if (!sessionService.hasRole(u.get(), "QUAN_TRI")) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Chỉ Quản trị viên được chỉnh sửa sản phẩm."));
        return null;
    }

    @PostMapping
    public ResponseEntity<?> create(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody Map<String, Object> body) {
        ResponseEntity<?> g = requireAdmin(auth);
        if (g != null) return g;

        String mamau = String.valueOf(body.getOrDefault("mamau", "")).trim().toUpperCase();
        String tensanpham = String.valueOf(body.getOrDefault("tensanpham", "")).trim();
        if (mamau.isEmpty() || tensanpham.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Mã mẫu và tên sản phẩm không được trống."));
        }
        if (sanPhamRepository.findByMamau(mamau).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Mã mẫu sản phẩm đã tồn tại."));
        }

        // HN5-1116: Ràng buộc mã SKU không trùng và giá bán > 0 (kiểm tra trước khi lưu sản phẩm)
        String initialSku = String.valueOf(body.getOrDefault("masku", mamau + "-TR-M")).trim().toUpperCase();
        BigDecimal initialPrice = new BigDecimal(String.valueOf(body.getOrDefault("giaban", "399000")));
        if (initialSku.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Mã SKU không được để trống."));
        }
        if (initialPrice.compareTo(BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Giá bán phải lớn hơn 0."));
        }
        if (bienTheRepository.findByMaskuIgnoreCase(initialSku).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Mã SKU đã tồn tại trong hệ thống."));
        }

        Long madanhmuc = Long.valueOf(String.valueOf(body.getOrDefault("madanhmuc", "1")));
        DanhMuc dm = danhMucRepository.findById(madanhmuc).orElseGet(() -> danhMucRepository.findAll().get(0));

        SanPham sp = new SanPham();
        sp.setMamau(mamau);
        sp.setTensanpham(tensanpham);
        sp.setDanhmuc(dm);
        sp.setChatlieu(String.valueOf(body.getOrDefault("chatlieu", "Cotton HACT")));
        sp.setMota(String.valueOf(body.getOrDefault("mota", "")));
        sp.setBangsize("Size S: Ngực 84 · Eo 66 | Size M: Ngực 88 · Eo 70 | Size L: Ngực 92 · Eo 74");
        sp.setAnhdaidien(String.valueOf(body.getOrDefault("anhdaidien", "/images/ao-somi-poplin-trang.png")));
        sp.setNoibat(Boolean.parseBoolean(String.valueOf(body.getOrDefault("noibat", "false"))));
        sp.setTrangthai("DANG_BAN");
        SanPham saved = sanPhamRepository.save(sp);

        // Tạo biến thể SKU mặc định đi kèm
        BienTheSanPham bt = new BienTheSanPham();
        bt.setSanpham(saved);
        bt.setMasku(initialSku);
        bt.setMausac(String.valueOf(body.getOrDefault("mausac", "Trắng")));
        bt.setKichco(String.valueOf(body.getOrDefault("kichco", "M")));
        bt.setGiaban(initialPrice);
        bt.setSoluongton(Math.max(0, Integer.parseInt(String.valueOf(body.getOrDefault("soluongton", "10")))));
        bt.setNguongcanhbao(2);
        bt.setHinhanh(saved.getAnhdaidien());
        bt.setTrangthai(bt.getSoluongton() > 0 ? "DANG_BAN" : "HET_HANG");
        bienTheRepository.save(bt);

        return ResponseEntity.status(HttpStatus.CREATED).body(sanPhamRepository.findById(saved.getMasanpham()).orElse(saved));
    }

    @PutMapping("/{mamau}")
    public ResponseEntity<?> update(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable String mamau,
            @RequestBody Map<String, Object> body) {
        ResponseEntity<?> g = requireAdmin(auth);
        if (g != null) return g;

        Optional<SanPham> opt = sanPhamRepository.findByMamau(mamau);
        if (opt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy sản phẩm."));

        SanPham sp = opt.get();
        if (body.get("tensanpham") != null) sp.setTensanpham(String.valueOf(body.get("tensanpham")).trim());
        if (body.get("chatlieu") != null) sp.setChatlieu(String.valueOf(body.get("chatlieu")).trim());
        if (body.get("trangthai") != null) {
            String tt = String.valueOf(body.get("trangthai"));
            sp.setTrangthai(tt.equals("Ngừng bán") || tt.equals("NGUNG_BAN") ? "NGUNG_BAN" : "DANG_BAN");
        }
        if (body.get("madanhmuc") != null) {
            Long dmId = Long.valueOf(String.valueOf(body.get("madanhmuc")));
            danhMucRepository.findById(dmId).ifPresent(sp::setDanhmuc);
        }
        sanPhamRepository.save(sp);

        if (body.get("variants") instanceof List<?> variantList) {
            for (Object item : variantList) {
                if (!(item instanceof Map<?, ?> m)) continue;
                String sku = String.valueOf(m.get("sku")).trim().toUpperCase();
                if (sku.isEmpty()) {
                    return ResponseEntity.badRequest().body(Map.of("message", "Mã SKU biến thể không được để trống."));
                }
                BigDecimal price = new BigDecimal(String.valueOf(m.get("price")));
                if (price.compareTo(BigDecimal.ZERO) <= 0) {
                    return ResponseEntity.badRequest().body(Map.of("message", "Giá bán biến thể phải lớn hơn 0."));
                }
                Optional<BienTheSanPham> btOpt = bienTheRepository.findByMaskuIgnoreCase(sku);
                if (btOpt.isPresent() && !btOpt.get().getSanpham().getMasanpham().equals(sp.getMasanpham())) {
                    return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                            "message", "Mã SKU " + sku + " đã thuộc về sản phẩm khác."
                    ));
                }
                BienTheSanPham bt = btOpt.orElseGet(() -> {
                    BienTheSanPham created = new BienTheSanPham();
                    created.setSanpham(sp);
                    created.setMasku(sku);
                    created.setNguongcanhbao(2);
                    created.setSoluongton(5);
                    return created;
                });
                if (m.get("color") != null) bt.setMausac(String.valueOf(m.get("color")));
                if (m.get("size") != null) bt.setKichco(String.valueOf(m.get("size")));
                bt.setGiaban(price);
                if (m.get("image") != null) bt.setHinhanh(String.valueOf(m.get("image")));
                if (m.get("stock") != null) {
                    int stock = Integer.parseInt(String.valueOf(m.get("stock")));
                    bt.setSoluongton(Math.max(0, stock));
                    bt.setTrangthai(stock > 0 ? "DANG_BAN" : "HET_HANG");
                }
                bienTheRepository.save(bt);
            }
        }

        return ResponseEntity.ok(sanPhamRepository.findByMamau(mamau).orElse(sp));
    }

    @DeleteMapping("/{mamau}")
    public ResponseEntity<?> delete(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable String mamau) {
        ResponseEntity<?> g = requireAdmin(auth);
        if (g != null) return g;

        Optional<SanPham> opt = sanPhamRepository.findByMamau(mamau);
        if (opt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy sản phẩm."));

        SanPham sp = opt.get();
        boolean usedInOrder = sp.getDanhsachbienthe().stream()
                .anyMatch(bt -> chiTietDonHangRepository.existsByMabienthe(bt.getMabienthe()));
        List<String> skus = sp.getDanhsachbienthe().stream().map(BienTheSanPham::getMasku).toList();
        boolean usedInChat = hoiThoaiRepository.existsByMamau(sp.getMamau())
                || (!skus.isEmpty() && hoiThoaiRepository.existsByMaskuIn(skus));
        if (usedInOrder || usedInChat) {
            sp.setTrangthai("NGUNG_BAN");
            sanPhamRepository.save(sp);
            return ResponseEntity.ok(Map.of(
                    "message", "Sản phẩm đã có trong đơn hàng hoặc hội thoại nên được chuyển sang trạng thái Ngừng bán.",
                    "action", "NGUNG_BAN"
            ));
        }

        sanPhamRepository.delete(sp);
        return ResponseEntity.ok(Map.of("message", "Đã xóa sản phẩm thành công.", "action", "DELETED"));
    }

    // HN5-1118: Quy tắc xóa biến thể (nếu đã phát sinh đơn hàng thì chuyển NGUNG_BAN thay vì xóa cứng)
    @DeleteMapping("/{mamau}/bien-the/{mabienthe}")
    public ResponseEntity<?> deleteVariant(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable String mamau,
            @PathVariable Long mabienthe) {
        ResponseEntity<?> g = requireAdmin(auth);
        if (g != null) return g;

        Optional<SanPham> spOpt = sanPhamRepository.findByMamau(mamau);
        if (spOpt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy sản phẩm."));

        Optional<BienTheSanPham> btOpt = bienTheRepository.findById(mabienthe);
        if (btOpt.isEmpty() || !btOpt.get().getSanpham().getMasanpham().equals(spOpt.get().getMasanpham())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy biến thể thuộc sản phẩm này."));
        }

        BienTheSanPham bt = btOpt.get();
        if (chiTietDonHangRepository.existsByMabienthe(bt.getMabienthe()) || hoiThoaiRepository.existsByMasku(bt.getMasku())) {
            bt.setTrangthai("NGUNG_BAN");
            bienTheRepository.save(bt);
            return ResponseEntity.ok(Map.of(
                    "message", "Biến thể " + bt.getMasku() + " đã có trong đơn hàng hoặc hội thoại nên được chuyển sang Ngừng bán.",
                    "action", "NGUNG_BAN"
            ));
        }

        bienTheRepository.delete(bt);
        return ResponseEntity.ok(Map.of("message", "Đã xóa biến thể " + bt.getMasku() + ".", "action", "DELETED"));
    }

    // HN5-1121: API cập nhật ảnh đại diện sản phẩm và ảnh theo biến thể SKU
    @PatchMapping("/{mamau}/hinh-anh")
    public ResponseEntity<?> updateImages(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable String mamau,
            @RequestBody Map<String, Object> body) {
        ResponseEntity<?> g = requireAdmin(auth);
        if (g != null) return g;

        Optional<SanPham> spOpt = sanPhamRepository.findByMamau(mamau);
        if (spOpt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Không tìm thấy sản phẩm."));

        SanPham sp = spOpt.get();
        if (body.get("anhdaidien") != null) {
            String cover = String.valueOf(body.get("anhdaidien")).trim();
            if (!cover.isEmpty()) {
                sp.setAnhdaidien(cover);
                sanPhamRepository.save(sp);
            }
        }
        if (body.get("masku") != null && body.get("hinhanh") != null) {
            String sku = String.valueOf(body.get("masku")).trim();
            String img = String.valueOf(body.get("hinhanh")).trim();
            bienTheRepository.findByMaskuIgnoreCase(sku).ifPresent(bt -> {
                if (bt.getSanpham().getMasanpham().equals(sp.getMasanpham()) && !img.isEmpty()) {
                    bt.setHinhanh(img);
                    bienTheRepository.save(bt);
                }
            });
        }
        return ResponseEntity.ok(Map.of(
                "message", "Đã cập nhật hình ảnh sản phẩm.",
                "sanPham", sanPhamRepository.findByMamau(mamau).orElse(sp)
        ));
    }
}
