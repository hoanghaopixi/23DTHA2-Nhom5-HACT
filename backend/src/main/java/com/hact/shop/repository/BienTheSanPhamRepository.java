package com.hact.shop.repository;

import com.hact.shop.entity.BienTheSanPham;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface BienTheSanPhamRepository extends JpaRepository<BienTheSanPham, Long> {
    Optional<BienTheSanPham> findByMaskuIgnoreCase(String masku);

    // HN5-1165: Khóa bi quan (PESSIMISTIC_WRITE) chống race condition khi nhiều giao dịch cùng mua SKU cuối
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM BienTheSanPham b WHERE b.mabienthe = :id")
    Optional<BienTheSanPham> findByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM BienTheSanPham b WHERE UPPER(b.masku) = UPPER(:masku)")
    Optional<BienTheSanPham> findByMaskuForUpdate(@Param("masku") String masku);
}
