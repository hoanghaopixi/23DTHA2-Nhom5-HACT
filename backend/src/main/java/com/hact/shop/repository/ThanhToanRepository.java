package com.hact.shop.repository;

import com.hact.shop.entity.ThanhToan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ThanhToanRepository extends JpaRepository<ThanhToan, Long> {
    List<ThanhToan> findByMadonhangOrderByThoigianthanhtoanDescMathanhtoanDesc(Long madonhang);
    Optional<ThanhToan> findFirstByMadonhangAndTrangthaiOrderByThoigianthanhtoanDescMathanhtoanDesc(Long madonhang, String trangthai);
    boolean existsByMagiaodich(String magiaodich);
}
