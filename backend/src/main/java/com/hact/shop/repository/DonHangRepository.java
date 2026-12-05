package com.hact.shop.repository;

import com.hact.shop.entity.DonHang;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DonHangRepository extends JpaRepository<DonHang, Long> {
    Optional<DonHang> findByMadon(String madon);
}
