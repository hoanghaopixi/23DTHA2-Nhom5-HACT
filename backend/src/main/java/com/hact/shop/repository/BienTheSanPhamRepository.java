package com.hact.shop.repository;

import com.hact.shop.entity.BienTheSanPham;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface BienTheSanPhamRepository extends JpaRepository<BienTheSanPham, Long> {
    Optional<BienTheSanPham> findByMaskuIgnoreCase(String masku);
}
