package com.hact.shop.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

// HN5-1178: Cấu trúc dòng dữ liệu đơn hàng đọc từ tệp Excel / CSV đa kênh
public class DongNhapDonCsvDto {
    private int dong;
    private String madonngoai;
    private String nguonbanRaw;
    private String nguonban;
    private String tenkhachhang;
    private String sodienthoai;
    private String diachigiaohang;
    private String masku;
    private String soluongRaw;
    private Integer soluong;
    private String tongtienRaw;
    private BigDecimal tongtienOverride;
    private String trangthaithanhtoan;
    private String ghichu;
    private final List<String> parseErrors = new ArrayList<>();

    public int getDong() { return dong; }
    public void setDong(int dong) { this.dong = dong; }
    public String getMadonngoai() { return madonngoai; }
    public void setMadonngoai(String madonngoai) { this.madonngoai = madonngoai; }
    public String getNguonbanRaw() { return nguonbanRaw; }
    public void setNguonbanRaw(String nguonbanRaw) { this.nguonbanRaw = nguonbanRaw; }
    public String getNguonban() { return nguonban; }
    public void setNguonban(String nguonban) { this.nguonban = nguonban; }
    public String getTenkhachhang() { return tenkhachhang; }
    public void setTenkhachhang(String tenkhachhang) { this.tenkhachhang = tenkhachhang; }
    public String getSodienthoai() { return sodienthoai; }
    public void setSodienthoai(String sodienthoai) { this.sodienthoai = sodienthoai; }
    public String getDiachigiaohang() { return diachigiaohang; }
    public void setDiachigiaohang(String diachigiaohang) { this.diachigiaohang = diachigiaohang; }
    public String getMasku() { return masku; }
    public void setMasku(String masku) { this.masku = masku; }
    public String getSoluongRaw() { return soluongRaw; }
    public void setSoluongRaw(String soluongRaw) { this.soluongRaw = soluongRaw; }
    public Integer getSoluong() { return soluong; }
    public void setSoluong(Integer soluong) { this.soluong = soluong; }
    public String getTongtienRaw() { return tongtienRaw; }
    public void setTongtienRaw(String tongtienRaw) { this.tongtienRaw = tongtienRaw; }
    public BigDecimal getTongtienOverride() { return tongtienOverride; }
    public void setTongtienOverride(BigDecimal tongtienOverride) { this.tongtienOverride = tongtienOverride; }
    public String getTrangthaithanhtoan() { return trangthaithanhtoan; }
    public void setTrangthaithanhtoan(String trangthaithanhtoan) { this.trangthaithanhtoan = trangthaithanhtoan; }
    public String getGhichu() { return ghichu; }
    public void setGhichu(String ghichu) { this.ghichu = ghichu; }
    public List<String> getParseErrors() { return parseErrors; }
}
