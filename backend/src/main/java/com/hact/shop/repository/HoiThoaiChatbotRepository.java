package com.hact.shop.repository;

import com.hact.shop.entity.HoiThoaiChatbot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface HoiThoaiChatbotRepository extends JpaRepository<HoiThoaiChatbot, Long> {
    List<HoiThoaiChatbot> findAllByOrderByNgaycapnhatDescMahoithoaiDesc();

    List<HoiThoaiChatbot> findByTrangthaiOrderByNgaycapnhatDescMahoithoaiDesc(String trangthai);

    Optional<HoiThoaiChatbot> findFirstByManguoidungAndTrangthaiInOrderByNgaycapnhatDescMahoithoaiDesc(
            Long manguoidung,
            Collection<String> trangthais
    );

    Optional<HoiThoaiChatbot> findFirstByMaphienAndTrangthaiInOrderByNgaycapnhatDescMahoithoaiDesc(
            String maphien,
            Collection<String> trangthais
    );

    boolean existsByMamau(String mamau);
    boolean existsByMasku(String masku);
    boolean existsByMaskuIn(Collection<String> skus);

    long countByTrangthai(String trangthai);
}
