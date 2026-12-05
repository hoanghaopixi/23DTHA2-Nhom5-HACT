package com.hact.shop.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "nguoidung")
public class NguoiDung {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long manguoidung;

    private String hoten;
    private String email;

    @JsonIgnore
    private String matkhaubam;

    private String sodienthoai;
    private String diachi;
    private String vaitro;
    private String trangthai;
    private LocalDateTime ngaytao;
    private LocalDateTime ngaycapnhat;

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (ngaytao == null) ngaytao = now;
        if (ngaycapnhat == null) ngaycapnhat = now;
        if (vaitro == null) vaitro = "KHACH_HANG";
        if (trangthai == null) trangthai = "HOAT_DONG";
    }

    @PreUpdate
    public void preUpdate() {
        ngaycapnhat = LocalDateTime.now();
    }

    public Long getManguoidung() { return manguoidung; }
    public void setManguoidung(Long manguoidung) { this.manguoidung = manguoidung; }
    public String getHoten() { return hoten; }
    public void setHoten(String hoten) { this.hoten = hoten; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMatkhaubam() { return matkhaubam; }
    public void setMatkhaubam(String matkhaubam) { this.matkhaubam = matkhaubam; }
    public String getSodienthoai() { return sodienthoai; }
    public void setSodienthoai(String sodienthoai) { this.sodienthoai = sodienthoai; }
    public String getDiachi() { return diachi; }
    public void setDiachi(String diachi) { this.diachi = diachi; }
    public String getVaitro() { return vaitro; }
    public void setVaitro(String vaitro) { this.vaitro = vaitro; }
    public String getTrangthai() { return trangthai; }
    public void setTrangthai(String trangthai) { this.trangthai = trangthai; }
    public LocalDateTime getNgaytao() { return ngaytao; }
    public void setNgaytao(LocalDateTime ngaytao) { this.ngaytao = ngaytao; }
    public LocalDateTime getNgaycapnhat() { return ngaycapnhat; }
    public void setNgaycapnhat(LocalDateTime ngaycapnhat) { this.ngaycapnhat = ngaycapnhat; }
}
