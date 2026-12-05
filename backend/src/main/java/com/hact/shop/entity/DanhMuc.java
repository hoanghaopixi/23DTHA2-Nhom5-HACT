package com.hact.shop.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "danhmuc")
public class DanhMuc {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long madanhmuc;

    private String tendanhmuc;
    private String duongdan;
    private String mota;
    private String trangthai;

    public Long getMadanhmuc() { return madanhmuc; }
    public void setMadanhmuc(Long madanhmuc) { this.madanhmuc = madanhmuc; }
    public String getTendanhmuc() { return tendanhmuc; }
    public void setTendanhmuc(String tendanhmuc) { this.tendanhmuc = tendanhmuc; }
    public String getDuongdan() { return duongdan; }
    public void setDuongdan(String duongdan) { this.duongdan = duongdan; }
    public String getMota() { return mota; }
    public void setMota(String mota) { this.mota = mota; }
    public String getTrangthai() { return trangthai; }
    public void setTrangthai(String trangthai) { this.trangthai = trangthai; }
}
