package com.hact.shop.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

// HN5-1174: Thực thể giao dịch thanh toán thử nghiệm Sandbox (bảng thanhtoan)
@Entity
@Table(name = "thanhtoan")
public class ThanhToan {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long mathanhtoan;

    private Long madonhang;
    private String magiaodich;
    private String phuongthuc;
    private BigDecimal sotien;
    private String trangthai;
    private LocalDateTime thoigianthanhtoan;
    private String ghichu;

    @PrePersist
    public void prePersist() {
        if (thoigianthanhtoan == null) thoigianthanhtoan = LocalDateTime.now();
        if (phuongthuc == null) phuongthuc = "SANDBOX_CHUYEN_KHOAN";
        if (trangthai == null) trangthai = "CHO_XU_LY";
    }

    public Long getMathanhtoan() { return mathanhtoan; }
    public void setMathanhtoan(Long mathanhtoan) { this.mathanhtoan = mathanhtoan; }
    public Long getMadonhang() { return madonhang; }
    public void setMadonhang(Long madonhang) { this.madonhang = madonhang; }
    public String getMagiaodich() { return magiaodich; }
    public void setMagiaodich(String magiaodich) { this.magiaodich = magiaodich; }
    public String getPhuongthuc() { return phuongthuc; }
    public void setPhuongthuc(String phuongthuc) { this.phuongthuc = phuongthuc; }
    public BigDecimal getSotien() { return sotien; }
    public void setSotien(BigDecimal sotien) { this.sotien = sotien; }
    public String getTrangthai() { return trangthai; }
    public void setTrangthai(String trangthai) { this.trangthai = trangthai; }
    public LocalDateTime getThoigianthanhtoan() { return thoigianthanhtoan; }
    public void setThoigianthanhtoan(LocalDateTime thoigianthanhtoan) { this.thoigianthanhtoan = thoigianthanhtoan; }
    public String getGhichu() { return ghichu; }
    public void setGhichu(String ghichu) { this.ghichu = ghichu; }
}
