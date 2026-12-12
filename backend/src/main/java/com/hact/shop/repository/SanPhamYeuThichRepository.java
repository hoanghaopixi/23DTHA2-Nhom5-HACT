package com.hact.shop.repository;

import com.hact.shop.entity.SanPhamYeuThich;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SanPhamYeuThichRepository extends JpaRepository<SanPhamYeuThich, Long> {
    List<SanPhamYeuThich> findByManguoidung(Long manguoidung);
    Optional<SanPhamYeuThich> findByManguoidungAndMasanpham(Long manguoidung, Long masanpham);
}
