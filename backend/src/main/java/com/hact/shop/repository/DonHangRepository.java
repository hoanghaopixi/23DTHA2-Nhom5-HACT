package com.hact.shop.repository;

import com.hact.shop.entity.DonHang;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DonHangRepository extends JpaRepository<DonHang, Long> {
    Optional<DonHang> findByMadon(String madon);

    Optional<DonHang> findByMadonIgnoreCase(String madon);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    // HN5-1249: So sánh trực tiếp để dùng index (collation đã không phân biệt hoa/thường); bọc UPPER() sẽ khóa cả bảng
    @Query("SELECT d FROM DonHang d WHERE d.madon = :madon")
    Optional<DonHang> findByMadonForUpdate(@Param("madon") String madon);

    List<DonHang> findAllByOrderByNgaydatDesc();

    List<DonHang> findByManguoidungOrderByNgaydatDesc(Long manguoidung);

    List<DonHang> findByNguonbanAndTrangthaidonOrderByNgaydatDesc(String nguonban, String trangthaidon);

    Optional<DonHang> findByNguonbanAndMadonngoaiIgnoreCase(String nguonban, String madonngoai);

    boolean existsByNguonbanAndMadonngoaiIgnoreCase(String nguonban, String madonngoai);
}
