package com.hact.shop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

// HN5-1202: Thực thể bảng lịch sử hội thoại Chatbot AI & tiếp nhận nhân viên (bảng hoithoaichatbot)
@Entity
@Table(name = "hoithoaichatbot")
public class HoiThoaiChatbot {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long mahoithoai;

    private Long manguoidung;
    private String maphien;
    private String tenkhach;
    private String lienhe;
    @Column(length = 20)
    private String mamau;
    @Column(length = 50)
    private String masku;
    private String lydochuyen;
    private String trangthai;
    private Long nhanvientiepnhan;
    private LocalDateTime thoigiantiepnhan;
    private LocalDateTime ngaytao;
    private LocalDateTime ngaycapnhat;

    @OneToMany(mappedBy = "hoithoai", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @OrderBy("thoigian ASC, matinnhan ASC")
    private List<TinNhanChatbot> tinnhan = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (ngaytao == null) ngaytao = now;
        if (ngaycapnhat == null) ngaycapnhat = now;
        if (trangthai == null || trangthai.isBlank()) trangthai = "AI_DANG_XU_LY";
    }

    @PreUpdate
    public void preUpdate() {
        ngaycapnhat = LocalDateTime.now();
    }

    public Long getMahoithoai() { return mahoithoai; }
    public void setMahoithoai(Long mahoithoai) { this.mahoithoai = mahoithoai; }
    public Long getManguoidung() { return manguoidung; }
    public void setManguoidung(Long manguoidung) { this.manguoidung = manguoidung; }
    public String getMaphien() { return maphien; }
    public void setMaphien(String maphien) { this.maphien = maphien; }
    public String getTenkhach() { return tenkhach; }
    public void setTenkhach(String tenkhach) { this.tenkhach = tenkhach; }
    public String getLienhe() { return lienhe; }
    public void setLienhe(String lienhe) { this.lienhe = lienhe; }
    public String getMamau() { return mamau; }
    public void setMamau(String mamau) { this.mamau = mamau; }
    public String getMasku() { return masku; }
    public void setMasku(String masku) { this.masku = masku; }
    public String getLydochuyen() { return lydochuyen; }
    public void setLydochuyen(String lydochuyen) { this.lydochuyen = lydochuyen; }
    public String getTrangthai() { return trangthai; }
    public void setTrangthai(String trangthai) { this.trangthai = trangthai; }
    public Long getNhanvientiepnhan() { return nhanvientiepnhan; }
    public void setNhanvientiepnhan(Long nhanvientiepnhan) { this.nhanvientiepnhan = nhanvientiepnhan; }
    public LocalDateTime getThoigiantiepnhan() { return thoigiantiepnhan; }
    public void setThoigiantiepnhan(LocalDateTime thoigiantiepnhan) { this.thoigiantiepnhan = thoigiantiepnhan; }
    public LocalDateTime getNgaytao() { return ngaytao; }
    public void setNgaytao(LocalDateTime ngaytao) { this.ngaytao = ngaytao; }
    public LocalDateTime getNgaycapnhat() { return ngaycapnhat; }
    public void setNgaycapnhat(LocalDateTime ngaycapnhat) { this.ngaycapnhat = ngaycapnhat; }
    public List<TinNhanChatbot> getTinnhan() { return tinnhan; }
    public void setTinnhan(List<TinNhanChatbot> tinnhan) { this.tinnhan = tinnhan; }
}
