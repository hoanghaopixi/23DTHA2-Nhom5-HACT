package com.hact.shop.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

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
    private BigDecimal tamtinh;
    private BigDecimal tiengiam;
    private BigDecimal tongtien;
    private String trangthaidon;
    private String trangthaithanhtoan;
    private LocalDateTime ngaydat;

    @OneToMany(mappedBy = "donhang", fetch = FetchType.EAGER)
    private List<ChiTietDonHang> chitiet = new ArrayList<>();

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
    public LocalDateTime getNgaydat() { return ngaydat; }
    public void setNgaydat(LocalDateTime ngaydat) { this.ngaydat = ngaydat; }
    public List<ChiTietDonHang> getChitiet() { return chitiet; }
    public void setChitiet(List<ChiTietDonHang> chitiet) { this.chitiet = chitiet; }
}
