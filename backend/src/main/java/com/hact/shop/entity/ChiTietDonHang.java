package com.hact.shop.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "chitietdonhang")
public class ChiTietDonHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long machitietdonhang;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "madonhang")
    @JsonIgnore
    private DonHang donhang;

    private Long mabienthe;
    private String tensanpham;
    private String masku;
    private String mausac;
    private String kichco;
    private Integer soluong;
    private BigDecimal dongia;
    private BigDecimal thanhtien;

    @Transient
    private String hinhanh;

    public Long getMachitietdonhang() { return machitietdonhang; }
    public void setMachitietdonhang(Long machitietdonhang) { this.machitietdonhang = machitietdonhang; }
    public DonHang getDonhang() { return donhang; }
    public void setDonhang(DonHang donhang) { this.donhang = donhang; }
    public Long getMabienthe() { return mabienthe; }
    public void setMabienthe(Long mabienthe) { this.mabienthe = mabienthe; }
    public String getTensanpham() { return tensanpham; }
    public void setTensanpham(String tensanpham) { this.tensanpham = tensanpham; }
    public String getMasku() { return masku; }
    public void setMasku(String masku) { this.masku = masku; }
    public String getMausac() { return mausac; }
    public void setMausac(String mausac) { this.mausac = mausac; }
    public String getKichco() { return kichco; }
    public void setKichco(String kichco) { this.kichco = kichco; }
    public Integer getSoluong() { return soluong; }
    public void setSoluong(Integer soluong) { this.soluong = soluong; }
    public BigDecimal getDongia() { return dongia; }
    public void setDongia(BigDecimal dongia) { this.dongia = dongia; }
    public BigDecimal getThanhtien() { return thanhtien; }
    public void setThanhtien(BigDecimal thanhtien) { this.thanhtien = thanhtien; }
    public String getHinhanh() { return hinhanh; }
    public void setHinhanh(String hinhanh) { this.hinhanh = hinhanh; }
}
