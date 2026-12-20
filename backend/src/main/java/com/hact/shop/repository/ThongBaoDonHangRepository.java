package com.hact.shop.repository;

import com.hact.shop.entity.ThongBaoDonHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ThongBaoDonHangRepository extends JpaRepository<ThongBaoDonHang, Long> {
    boolean existsByMadonhangAndTrangthaidon(Long madonhang, String trangthaidon);
    List<ThongBaoDonHang> findByMadonhangOrderByNgayguiDescMathongbaoDesc(Long madonhang);
    List<ThongBaoDonHang> findByManguoidungOrderByNgayguiDescMathongbaoDesc(Long manguoidung);
    List<ThongBaoDonHang> findAllByOrderByNgayguiDescMathongbaoDesc();
}
