package com.hact.shop.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "bienthesanpham")
public class BienTheSanPham {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long mabienthe;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "masanpham")
    @JsonIgnore
    private SanPham sanpham;

    private String masku;
    private String mausac;
    private String kichco;
    private BigDecimal giaban;
    private Integer soluongton;
    private Integer nguongcanhbao;
    private String hinhanh;
    private String trangthai;

    public Long getMabienthe() { return mabienthe; }
    public void setMabienthe(Long mabienthe) { this.mabienthe = mabienthe; }
    public SanPham getSanpham() { return sanpham; }
    public void setSanpham(SanPham sanpham) { this.sanpham = sanpham; }
    public String getMasku() { return masku; }
    public void setMasku(String masku) { this.masku = masku; }
    public String getMausac() { return mausac; }
    public void setMausac(String mausac) { this.mausac = mausac; }
    public String getKichco() { return kichco; }
    public void setKichco(String kichco) { this.kichco = kichco; }
    public BigDecimal getGiaban() { return giaban; }
    public void setGiaban(BigDecimal giaban) { this.giaban = giaban; }
    public Integer getSoluongton() { return soluongton; }
    public void setSoluongton(Integer soluongton) { this.soluongton = soluongton; }
    public Integer getNguongcanhbao() { return nguongcanhbao; }
    public void setNguongcanhbao(Integer nguongcanhbao) { this.nguongcanhbao = nguongcanhbao; }
    public String getHinhanh() { return hinhanh; }
    public void setHinhanh(String hinhanh) { this.hinhanh = hinhanh; }
    public String getTrangthai() { return trangthai; }
    public void setTrangthai(String trangthai) { this.trangthai = trangthai; }
}
