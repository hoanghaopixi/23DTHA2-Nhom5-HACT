package com.hact.shop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

// HN5-1128: Thực thể giỏ hàng gắn 1-1 với tài khoản người dùng (bảng giohang)
@Entity
@Table(name = "giohang")
public class GioHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long magiohang;

    private Long manguoidung;
    private LocalDateTime ngaytao;
    private LocalDateTime ngaycapnhat;

    @OneToMany(mappedBy = "giohang", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<ChiTietGioHang> chitiet = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (ngaytao == null) ngaytao = now;
        if (ngaycapnhat == null) ngaycapnhat = now;
    }

    @PreUpdate
    public void preUpdate() {
        ngaycapnhat = LocalDateTime.now();
    }

    public Long getMagiohang() { return magiohang; }
    public void setMagiohang(Long magiohang) { this.magiohang = magiohang; }
    public Long getManguoidung() { return manguoidung; }
    public void setManguoidung(Long manguoidung) { this.manguoidung = manguoidung; }
    public LocalDateTime getNgaytao() { return ngaytao; }
    public void setNgaytao(LocalDateTime ngaytao) { this.ngaytao = ngaytao; }
    public LocalDateTime getNgaycapnhat() { return ngaycapnhat; }
    public void setNgaycapnhat(LocalDateTime ngaycapnhat) { this.ngaycapnhat = ngaycapnhat; }
    public List<ChiTietGioHang> getChitiet() { return chitiet; }
    public void setChitiet(List<ChiTietGioHang> chitiet) { this.chitiet = chitiet; }
}
