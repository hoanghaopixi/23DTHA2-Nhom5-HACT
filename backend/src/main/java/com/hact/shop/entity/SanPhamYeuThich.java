package com.hact.shop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "sanphamyeuthich")
public class SanPhamYeuThich {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long mayeuthich;

    private Long manguoidung;
    private Long masanpham;
    private LocalDateTime ngayluu;

    @PrePersist
    public void prePersist() {
        if (ngayluu == null) ngayluu = LocalDateTime.now();
    }

    public Long getMayeuthich() { return mayeuthich; }
    public void setMayeuthich(Long mayeuthich) { this.mayeuthich = mayeuthich; }
    public Long getManguoidung() { return manguoidung; }
    public void setManguoidung(Long manguoidung) { this.manguoidung = manguoidung; }
    public Long getMasanpham() { return masanpham; }
    public void setMasanpham(Long masanpham) { this.masanpham = masanpham; }
    public LocalDateTime getNgayluu() { return ngayluu; }
    public void setNgayluu(LocalDateTime ngayluu) { this.ngayluu = ngayluu; }
}
