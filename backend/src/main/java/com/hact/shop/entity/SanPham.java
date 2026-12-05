package com.hact.shop.entity;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "sanpham")
public class SanPham {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long masanpham;

    private String mamau;
    private String tensanpham;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "madanhmuc")
    private DanhMuc danhmuc;

    private String chatlieu;

    @Column(columnDefinition = "TEXT")
    private String mota;

    private String bangsize;
    private String anhdaidien;
    private Boolean noibat;
    private String trangthai;

    @OneToMany(mappedBy = "sanpham", fetch = FetchType.EAGER)
    private List<BienTheSanPham> danhsachbienthe = new ArrayList<>();

    public Long getMasanpham() { return masanpham; }
    public void setMasanpham(Long masanpham) { this.masanpham = masanpham; }
    public String getMamau() { return mamau; }
    public void setMamau(String mamau) { this.mamau = mamau; }
    public String getTensanpham() { return tensanpham; }
    public void setTensanpham(String tensanpham) { this.tensanpham = tensanpham; }
    public DanhMuc getDanhmuc() { return danhmuc; }
    public void setDanhmuc(DanhMuc danhmuc) { this.danhmuc = danhmuc; }
    public String getChatlieu() { return chatlieu; }
    public void setChatlieu(String chatlieu) { this.chatlieu = chatlieu; }
    public String getMota() { return mota; }
    public void setMota(String mota) { this.mota = mota; }
    public String getBangsize() { return bangsize; }
    public void setBangsize(String bangsize) { this.bangsize = bangsize; }
    public String getAnhdaidien() { return anhdaidien; }
    public void setAnhdaidien(String anhdaidien) { this.anhdaidien = anhdaidien; }
    public Boolean getNoibat() { return noibat; }
    public void setNoibat(Boolean noibat) { this.noibat = noibat; }
    public String getTrangthai() { return trangthai; }
    public void setTrangthai(String trangthai) { this.trangthai = trangthai; }
    public List<BienTheSanPham> getDanhsachbienthe() { return danhsachbienthe; }
    public void setDanhsachbienthe(List<BienTheSanPham> danhsachbienthe) { this.danhsachbienthe = danhsachbienthe; }
}
