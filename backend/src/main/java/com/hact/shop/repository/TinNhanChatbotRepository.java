package com.hact.shop.repository;

import com.hact.shop.entity.TinNhanChatbot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TinNhanChatbotRepository extends JpaRepository<TinNhanChatbot, Long> {
    List<TinNhanChatbot> findByHoithoai_MahoithoaiOrderByThoigianAscMatinnhanAsc(Long mahoithoai);
}
