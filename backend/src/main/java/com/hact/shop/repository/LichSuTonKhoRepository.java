package com.hact.shop.repository;

import com.hact.shop.entity.LichSuTonKho;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LichSuTonKhoRepository extends JpaRepository<LichSuTonKho, Long> {
    List<LichSuTonKho> findTop30ByOrderByThoigianDesc();
    boolean existsByMadonhangAndLoai(Long madonhang, String loai);
    List<LichSuTonKho> findByMadonhangOrderByThoigianAsc(Long madonhang);
}
