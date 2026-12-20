package com.hact.shop.repository;

import com.hact.shop.entity.GioHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GioHangRepository extends JpaRepository<GioHang, Long> {
    Optional<GioHang> findByManguoidung(Long manguoidung);
}
