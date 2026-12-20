package com.hact.shop.repository;

import com.hact.shop.entity.KhuyenMai;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface KhuyenMaiRepository extends JpaRepository<KhuyenMai, Long> {
    Optional<KhuyenMai> findByMagiamgiaIgnoreCase(String magiamgia);
}
