package com.hact.shop.repository;

import com.hact.shop.entity.ChiTietGioHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChiTietGioHangRepository extends JpaRepository<ChiTietGioHang, Long> {
    List<ChiTietGioHang> findByGiohang_MagiohangOrderByMachitietgiohangAsc(Long magiohang);
    Optional<ChiTietGioHang> findByGiohang_MagiohangAndMabienthe(Long magiohang, Long mabienthe);
    void deleteByGiohang_Magiohang(Long magiohang);
}
