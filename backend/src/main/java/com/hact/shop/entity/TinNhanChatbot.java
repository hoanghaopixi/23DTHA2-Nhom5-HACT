package com.hact.shop.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

// HN5-1202: Thực thể từng dòng tin nhắn trong hội thoại chatbot (bảng tinnhanchatbot)
@Entity
@Table(name = "tinnhanchatbot")
public class TinNhanChatbot {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long matinnhan;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mahoithoai", nullable = false)
    @JsonIgnore
    private HoiThoaiChatbot hoithoai;

    private String nguoigui;

    @Column(columnDefinition = "TEXT")
    private String noidung;

    private LocalDateTime thoigian;

    @PrePersist
    public void prePersist() {
        if (thoigian == null) thoigian = LocalDateTime.now();
        if (nguoigui == null || nguoigui.isBlank()) nguoigui = "KHACH_HANG";
    }

    public Long getMatinnhan() { return matinnhan; }
    public void setMatinnhan(Long matinnhan) { this.matinnhan = matinnhan; }
    public HoiThoaiChatbot getHoithoai() { return hoithoai; }
    public void setHoithoai(HoiThoaiChatbot hoithoai) { this.hoithoai = hoithoai; }
    public String getNguoigui() { return nguoigui; }
    public void setNguoigui(String nguoigui) { this.nguoigui = nguoigui; }
    public String getNoidung() { return noidung; }
    public void setNoidung(String noidung) { this.noidung = noidung; }
    public LocalDateTime getThoigian() { return thoigian; }
    public void setThoigian(LocalDateTime thoigian) { this.thoigian = thoigian; }
}
