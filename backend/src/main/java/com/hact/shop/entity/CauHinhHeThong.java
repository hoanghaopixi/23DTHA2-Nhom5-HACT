package com.hact.shop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

// HN5-1202: Thực thể lưu cấu hình hệ thống & trạng thái Chatbot AI (bảng cauhinhhethong)
@Entity
@Table(name = "cauhinhhethong")
public class CauHinhHeThong {
    @Id
    @Column(length = 80, nullable = false, updatable = false)
    private String khoacauhinh;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String giatri;

    private String mota;
    private LocalDateTime ngaycapnhat;

    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        ngaycapnhat = LocalDateTime.now();
    }

    public String getKhoacauhinh() { return khoacauhinh; }
    public void setKhoacauhinh(String khoacauhinh) { this.khoacauhinh = khoacauhinh; }
    public String getGiatri() { return giatri; }
    public void setGiatri(String giatri) { this.giatri = giatri; }
    public String getMota() { return mota; }
    public void setMota(String mota) { this.mota = mota; }
    public LocalDateTime getNgaycapnhat() { return ngaycapnhat; }
    public void setNgaycapnhat(LocalDateTime ngaycapnhat) { this.ngaycapnhat = ngaycapnhat; }
}
