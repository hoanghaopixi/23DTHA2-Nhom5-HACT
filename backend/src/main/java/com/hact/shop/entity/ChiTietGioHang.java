package com.hact.shop.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

// HN5-1128: Dòng biến thể SKU trong giỏ hàng (bảng chitietgiohang)
@Entity
@Table(name = "chitietgiohang")
public class ChiTietGioHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long machitietgiohang;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "magiohang", nullable = false)
    @JsonIgnore
    private GioHang giohang;

    private Long mabienthe;
    private Integer soluong;
    private LocalDateTime ngaythem;

    @PrePersist
    public void prePersist() {
        if (ngaythem == null) ngaythem = LocalDateTime.now();
    }

    public Long getMachitietgiohang() { return machitietgiohang; }
    public void setMachitietgiohang(Long machitietgiohang) { this.machitietgiohang = machitietgiohang; }
    public GioHang getGiohang() { return giohang; }
    public void setGiohang(GioHang giohang) { this.giohang = giohang; }
    public Long getMabienthe() { return mabienthe; }
    public void setMabienthe(Long mabienthe) { this.mabienthe = mabienthe; }
    public Integer getSoluong() { return soluong; }
    public void setSoluong(Integer soluong) { this.soluong = soluong; }
    public LocalDateTime getNgaythem() { return ngaythem; }
    public void setNgaythem(LocalDateTime ngaythem) { this.ngaythem = ngaythem; }
}
