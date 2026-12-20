package com.hact.shop.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "khuyenmai")
public class KhuyenMai {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long makhuyenmai;

    private String magiamgia;
    private String tenkhuyenmai;
    private String loaigiam;
    private BigDecimal giatrigiam;
    private BigDecimal donhangtoithieu;
    private Integer soluotgiamtoida;
    private Integer soluotdasudung;
    private LocalDateTime ngaybatdau;
    private LocalDateTime ngayketthuc;
    private String trangthai;

    @PrePersist
    public void prePersist() {
        if (soluotdasudung == null) soluotdasudung = 0;
        if (trangthai == null) trangthai = "HOAT_DONG";
    }

    public Long getMakhuyenmai() { return makhuyenmai; }
    public void setMakhuyenmai(Long makhuyenmai) { this.makhuyenmai = makhuyenmai; }
    public String getMagiamgia() { return magiamgia; }
    public void setMagiamgia(String magiamgia) { this.magiamgia = magiamgia; }
    public String getTenkhuyenmai() { return tenkhuyenmai; }
    public void setTenkhuyenmai(String tenkhuyenmai) { this.tenkhuyenmai = tenkhuyenmai; }
    public String getLoaigiam() { return loaigiam; }
    public void setLoaigiam(String loaigiam) { this.loaigiam = loaigiam; }
    public BigDecimal getGiatrigiam() { return giatrigiam; }
    public void setGiatrigiam(BigDecimal giatrigiam) { this.giatrigiam = giatrigiam; }
    public BigDecimal getDonhangtoithieu() { return donhangtoithieu; }
    public void setDonhangtoithieu(BigDecimal donhangtoithieu) { this.donhangtoithieu = donhangtoithieu; }
    public Integer getSoluotgiamtoida() { return soluotgiamtoida; }
    public void setSoluotgiamtoida(Integer soluotgiamtoida) { this.soluotgiamtoida = soluotgiamtoida; }
    public Integer getSoluotdasudung() { return soluotdasudung; }
    public void setSoluotdasudung(Integer soluotdasudung) { this.soluotdasudung = soluotdasudung; }
    public LocalDateTime getNgaybatdau() { return ngaybatdau; }
    public void setNgaybatdau(LocalDateTime ngaybatdau) { this.ngaybatdau = ngaybatdau; }
    public LocalDateTime getNgayketthuc() { return ngayketthuc; }
    public void setNgayketthuc(LocalDateTime ngayketthuc) { this.ngayketthuc = ngayketthuc; }
    public String getTrangthai() { return trangthai; }
    public void setTrangthai(String trangthai) { this.trangthai = trangthai; }
}
