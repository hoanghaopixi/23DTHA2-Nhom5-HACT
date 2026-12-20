package com.hact.shop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

// HN5-1191: Thực thể nhật ký thông báo / email trạng thái đơn hàng (bảng thongbaodonhang)
@Entity
@Table(name = "thongbaodonhang")
public class ThongBaoDonHang {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long mathongbao;

    private Long madonhang;
    private Long manguoidung;
    private String emailnhan;
    private String tieude;

    @Column(columnDefinition = "TEXT")
    private String noidung;

    private String trangthaidon;
    private Boolean dagui;
    private LocalDateTime ngaygui;

    @PrePersist
    public void prePersist() {
        if (ngaygui == null) ngaygui = LocalDateTime.now();
        if (dagui == null) dagui = true;
    }

    public Long getMathongbao() { return mathongbao; }
    public void setMathongbao(Long mathongbao) { this.mathongbao = mathongbao; }
    public Long getMadonhang() { return madonhang; }
    public void setMadonhang(Long madonhang) { this.madonhang = madonhang; }
    public Long getManguoidung() { return manguoidung; }
    public void setManguoidung(Long manguoidung) { this.manguoidung = manguoidung; }
    public String getEmailnhan() { return emailnhan; }
    public void setEmailnhan(String emailnhan) { this.emailnhan = emailnhan; }
    public String getTieude() { return tieude; }
    public void setTieude(String tieude) { this.tieude = tieude; }
    public String getNoidung() { return noidung; }
    public void setNoidung(String noidung) { this.noidung = noidung; }
    public String getTrangthaidon() { return trangthaidon; }
    public void setTrangthaidon(String trangthaidon) { this.trangthaidon = trangthaidon; }
    public Boolean getDagui() { return dagui; }
    public void setDagui(Boolean dagui) { this.dagui = dagui; }
    public LocalDateTime getNgaygui() { return ngaygui; }
    public void setNgaygui(LocalDateTime ngaygui) { this.ngaygui = ngaygui; }
}
