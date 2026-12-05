package com.hact.shop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "tokendatlaimatkhau")
public class TokenDatLaiMatKhau {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long matoken;

    private Long manguoidung;
    private String chuoitoken;
    private LocalDateTime thoigianhethan;
    private Boolean dasudung;
    private LocalDateTime ngaytao;

    @PrePersist
    public void prePersist() {
        if (ngaytao == null) ngaytao = LocalDateTime.now();
        if (dasudung == null) dasudung = false;
    }

    public Long getMatoken() { return matoken; }
    public void setMatoken(Long matoken) { this.matoken = matoken; }
    public Long getManguoidung() { return manguoidung; }
    public void setManguoidung(Long manguoidung) { this.manguoidung = manguoidung; }
    public String getChuoitoken() { return chuoitoken; }
    public void setChuoitoken(String chuoitoken) { this.chuoitoken = chuoitoken; }
    public LocalDateTime getThoigianhethan() { return thoigianhethan; }
    public void setThoigianhethan(LocalDateTime thoigianhethan) { this.thoigianhethan = thoigianhethan; }
    public Boolean getDasudung() { return dasudung; }
    public void setDasudung(Boolean dasudung) { this.dasudung = dasudung; }
    public LocalDateTime getNgaytao() { return ngaytao; }
    public void setNgaytao(LocalDateTime ngaytao) { this.ngaytao = ngaytao; }
}
