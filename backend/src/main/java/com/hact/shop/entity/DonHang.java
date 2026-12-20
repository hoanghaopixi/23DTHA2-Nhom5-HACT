package com.hact.shop.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

// HN5-1187: Thực thể đơn hàng đa kênh đầy đủ thuộc tính chuẩn schema QLDACNTT
@Entity
@Table(name = "donhang")
public class DonHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long madonhang;

    private String madon;
    private Long manguoidung;
    private String tenkhachhang;
    private String sodienthoai;
    private String diachigiaohang;
    private String nguonban;
    private String cachghinhan;
    private String madonngoai;
    private Long makhuyenmai;
    private BigDecimal tamtinh;
    private BigDecimal tiengiam;
    private BigDecimal tongtien;
    private String trangthaidon;
    private String trangthaithanhtoan;
    private Boolean dahoanton;
    private String ghichu;
    private LocalDateTime ngaydat;
    private LocalDateTime ngaycapnhat;

    @Transient
    private String magiamgia;

    @OneToMany(mappedBy = "donhang", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<ChiTietDonHang> chitiet = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (ngaydat == null) ngaydat = now;
        if (ngaycapnhat == null) ngaycapnhat = now;
        if (nguonban == null) nguonban = "WEBSITE";
        if (cachghinhan == null) cachghinhan = "WEBSITE";
        if (tamtinh == null) tamtinh = BigDecimal.ZERO;
        if (tiengiam == null) tiengiam = BigDecimal.ZERO;
        if (tongtien == null) tongtien = BigDecimal.ZERO;
        if (trangthaidon == null) trangthaidon = "CHO_XAC_NHAN";
        if (trangthaithanhtoan == null) trangthaithanhtoan = "CHUA_THANH_TOAN";
        if (dahoanton == null) dahoanton = false;
    }

    @PreUpdate
    public void preUpdate() {
        ngaycapnhat = LocalDateTime.now();
    }

    public Long getMadonhang() { return madonhang; }
    public void setMadonhang(Long madonhang) { this.madonhang = madonhang; }
    public String getMadon() { return madon; }
    public void setMadon(String madon) { this.madon = madon; }
    public Long getManguoidung() { return manguoidung; }
    public void setManguoidung(Long manguoidung) { this.manguoidung = manguoidung; }
    public String getTenkhachhang() { return tenkhachhang; }
    public void setTenkhachhang(String tenkhachhang) { this.tenkhachhang = tenkhachhang; }
    public String getSodienthoai() { return sodienthoai; }
    public void setSodienthoai(String sodienthoai) { this.sodienthoai = sodienthoai; }
    public String getDiachigiaohang() { return diachigiaohang; }
    public void setDiachigiaohang(String diachigiaohang) { this.diachigiaohang = diachigiaohang; }
    public String getNguonban() { return nguonban; }
    public void setNguonban(String nguonban) { this.nguonban = nguonban; }
    public String getCachghinhan() { return cachghinhan; }
    public void setCachghinhan(String cachghinhan) { this.cachghinhan = cachghinhan; }
    public String getMadonngoai() { return madonngoai; }
    public void setMadonngoai(String madonngoai) { this.madonngoai = madonngoai; }
    public Long getMakhuyenmai() { return makhuyenmai; }
    public void setMakhuyenmai(Long makhuyenmai) { this.makhuyenmai = makhuyenmai; }
    public BigDecimal getTamtinh() { return tamtinh; }
    public void setTamtinh(BigDecimal tamtinh) { this.tamtinh = tamtinh; }
    public BigDecimal getTiengiam() { return tiengiam; }
    public void setTiengiam(BigDecimal tiengiam) { this.tiengiam = tiengiam; }
    public BigDecimal getTongtien() { return tongtien; }
    public void setTongtien(BigDecimal tongtien) { this.tongtien = tongtien; }
    public String getTrangthaidon() { return trangthaidon; }
    public void setTrangthaidon(String trangthaidon) { this.trangthaidon = trangthaidon; }
    public String getTrangthaithanhtoan() { return trangthaithanhtoan; }
    public void setTrangthaithanhtoan(String trangthaithanhtoan) { this.trangthaithanhtoan = trangthaithanhtoan; }
    public Boolean getDahoanton() { return dahoanton; }
    public void setDahoanton(Boolean dahoanton) { this.dahoanton = dahoanton; }
    public String getGhichu() { return ghichu; }
    public void setGhichu(String ghichu) { this.ghichu = ghichu; }
    public LocalDateTime getNgaydat() { return ngaydat; }
    public void setNgaydat(LocalDateTime ngaydat) { this.ngaydat = ngaydat; }
    public LocalDateTime getNgaycapnhat() { return ngaycapnhat; }
    public void setNgaycapnhat(LocalDateTime ngaycapnhat) { this.ngaycapnhat = ngaycapnhat; }
    public String getMagiamgia() { return magiamgia; }
    public void setMagiamgia(String magiamgia) { this.magiamgia = magiamgia; }
    public List<ChiTietDonHang> getChitiet() { return chitiet; }
    public void setChitiet(List<ChiTietDonHang> chitiet) { this.chitiet = chitiet; }
}
