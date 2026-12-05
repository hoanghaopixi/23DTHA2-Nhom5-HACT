package com.hact.shop.repository;

import com.hact.shop.entity.SanPham;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface SanPhamRepository extends JpaRepository<SanPham, Long> {
    Optional<SanPham> findByMamau(String mamau);
}
