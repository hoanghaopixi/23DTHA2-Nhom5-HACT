package com.hact.shop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "lichsutonkho")
public class LichSuTonKho {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long malichsu;

    private Long mabienthe;
    private Long madonhang;
    private String loai;
    private Integer soluongthaydoi;
    private Integer tontruoc;
    private Integer tonsau;
    private String nguoilam;
    private String ghichu;
    private LocalDateTime thoigian;

    @PrePersist
    public void prePersist() {
        if (thoigian == null) thoigian = LocalDateTime.now();
    }

    public Long getMalichsu() { return malichsu; }
    public void setMalichsu(Long malichsu) { this.malichsu = malichsu; }
    public Long getMabienthe() { return mabienthe; }
    public void setMabienthe(Long mabienthe) { this.mabienthe = mabienthe; }
    public Long getMadonhang() { return madonhang; }
    public void setMadonhang(Long madonhang) { this.madonhang = madonhang; }
    public String getLoai() { return loai; }
    public void setLoai(String loai) { this.loai = loai; }
    public Integer getSoluongthaydoi() { return soluongthaydoi; }
    public void setSoluongthaydoi(Integer soluongthaydoi) { this.soluongthaydoi = soluongthaydoi; }
    public Integer getTontruoc() { return tontruoc; }
    public void setTontruoc(Integer tontruoc) { this.tontruoc = tontruoc; }
    public Integer getTonsau() { return tonsau; }
    public void setTonsau(Integer tonsau) { this.tonsau = tonsau; }
    public String getNguoilam() { return nguoilam; }
    public void setNguoilam(String nguoilam) { this.nguoilam = nguoilam; }
    public String getGhichu() { return ghichu; }
    public void setGhichu(String ghichu) { this.ghichu = ghichu; }
    public LocalDateTime getThoigian() { return thoigian; }
    public void setThoigian(LocalDateTime thoigian) { this.thoigian = thoigian; }
}
