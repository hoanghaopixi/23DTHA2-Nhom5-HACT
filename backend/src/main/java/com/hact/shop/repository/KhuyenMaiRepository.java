package com.hact.shop.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import com.hact.shop.entity.KhuyenMai;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface KhuyenMaiRepository extends JpaRepository<KhuyenMai, Long> {
    Optional<KhuyenMai> findByMagiamgiaIgnoreCase(String magiamgia);

    // Khóa dòng mã giảm giá khi dùng để không vượt số lượt tối đa lúc đặt đồng thời
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT k FROM KhuyenMai k WHERE k.magiamgia = :code")
    Optional<KhuyenMai> findByMagiamgiaForUpdate(@Param("code") String code);

    // HN5-1255: Hoàn lại một lượt dùng khi đơn bị hủy
    @Modifying
    @Query("UPDATE KhuyenMai k SET k.soluotdasudung = k.soluotdasudung - 1 WHERE k.makhuyenmai = :id AND k.soluotdasudung > 0")
    int restoreUsage(@Param("id") Long id);
}
