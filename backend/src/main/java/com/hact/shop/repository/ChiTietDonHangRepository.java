package com.hact.shop.repository;

import com.hact.shop.entity.ChiTietDonHang;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChiTietDonHangRepository extends JpaRepository<ChiTietDonHang, Long> {
    boolean existsByMabienthe(Long mabienthe);
}
