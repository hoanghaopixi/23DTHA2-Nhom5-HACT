package com.hact.shop.service;

import com.hact.shop.entity.*;
import com.hact.shop.repository.*;
import java.math.BigDecimal;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ChatbotRecommendationTest {
    final SanPhamRepository products = mock(SanPhamRepository.class);
    final BienTheSanPhamRepository variants = mock(BienTheSanPhamRepository.class);
    final ChatbotSanPhamToolService tool = new ChatbotSanPhamToolService(products, variants,
            mock(KhuyenMaiRepository.class), new GeminiDataFilterService());

    @Test void rankingOrdersByRelevanceThenStock() {
        SanPham weaker = product("SM01", "Lụa", variant(250000, 30));
        weaker.setMota("linen");
        SanPham low = product("SM02", "Linen", variant(250000, 2));
        SanPham high = product("SM03", "Linen", variant(250000, 8));
        when(products.findAll()).thenReturn(List.of(weaker, low, high));
        var rows = lookup("linen", "linen");
        assertEquals(List.of("SM03", "SM02", "SM01"), rows.stream().map(r -> r.get("mamau")).toList());
    }

    @Test void originalQuestionConstrainsEvenBroadToolArgumentsAndCardUsesOnlyEligibleStock() {
        var sold = variant(100000, 0);
        var inactive = variant(110000, 20); inactive.setTrangthai("NGUNG_BAN");
        var wrongColor = variant(120000, 9); wrongColor.setMausac("Đen");
        var wrongSize = variant(130000, 8); wrongSize.setKichco("S");
        var sp = product("SM01", "Sơ mi", sold, inactive, wrongColor, wrongSize, variant(350000, 9), variant(240000, 4));
        SanPham wrongCategory = product("AT01", "Áo thun", variant(200000, 8));
        wrongCategory.getDanhmuc().setDuongdan("ao-thun");
        when(products.findAll()).thenReturn(List.of(wrongCategory, sp));
        var rows = lookup("gợi ý", "Gợi ý sơ mi trắng size M dưới 300k");
        assertEquals(1, rows.size());
        assertEquals(240000L, rows.get(0).get("giaThapNhat"));
        var cards = tool.buildRecommendationCards(rows, "SM01");
        assertEquals(1, cards.size());
        assertEquals(240000L, cards.get(0).get("price")); assertEquals(4, cards.get(0).get("stock"));
        assertEquals(List.of("Trắng"), cards.get(0).get("colors")); assertEquals(List.of("M"), cards.get(0).get("sizes"));
        when(products.findByMamau("SM01")).thenReturn(Optional.of(sp));
        assertTrue(lookup("SM01", "Quần SM01").isEmpty());
        assertTrue(lookup("SM01", "SM01 size L").isEmpty());
        assertTrue(lookup("SM01", "SM01 dưới 90k").isEmpty());
    }

    @Test void soldOutExactSkuNeverInheritsSiblingStockOrCard() {
        var sold = variant(210000, 0); sold.setTrangthai("HET_HANG"); sold.setMasku("SM01-TR-M");
        var sp = product("SM01", "Sơ mi", sold, variant(330000, 8));
        when(variants.findByMaskuIgnoreCase("sm01-tr-m")).thenReturn(Optional.of(sold));
        var rows = lookup("SM01", "SM01-TR-M còn hàng không?");
        assertEquals(1, rows.size()); assertEquals(0, rows.get(0).get("tongTonKho"));
        assertEquals(210000L, rows.get(0).get("giaThapNhat"));
        assertTrue(tool.buildRecommendationCards(rows, "SM01").isEmpty());
        sp.setTrangthai("NGUNG_BAN"); assertTrue(lookup("SM01", "SM01-TR-M").isEmpty());
    }

    @Test void explicitCodesNeverReloadOrPad() {
        when(products.findAll()).thenReturn(List.of(product("SM01", "Một", variant(150000, 3)), product("SM02", "Hai", variant(200000, 4))));
        var rows = lookup("", "");
        assertEquals(List.of("SM01"),tool.buildRecommendationCards(rows,"SM99 rồi SM01, SM01").stream().map(c -> c.get("id")).toList());
        assertTrue(tool.buildRecommendationCards(rows, "SM99").isEmpty());
        verify(products, never()).findByMamau(anyString());
    }

    @Test void offlineLookupDoesNotConfuseTheoWithWaistOrInventCatalogSize() {
        var sizing = mock(ChatbotSoDoTuVanService.class);
        var client = new GeminiApiClientService(null, null, null, tool, sizing, null, "offline", 5);
        var reply = client.buildDeterministicDatabaseReply(null, null, "Gợi ý theo ngân sách", null, null);
        assertTrue(reply.sanPhamGoiY().isEmpty()); assertFalse(reply.traLoi().contains("50"));
        verifyNoInteractions(sizing);
    }

    @SuppressWarnings("unchecked")
    List<Map<String,Object>> lookup(String kw, String question) {
        return (List<Map<String,Object>>) tool.traCuuSanPham(kw, "", "", "", null, question).get("sanPham");
    }
    SanPham product(String code, String name, BienTheSanPham... items) {
        var sp = new SanPham(); sp.setMamau(code); sp.setTensanpham(name); sp.setTrangthai("DANG_BAN");
        var dm = new DanhMuc(); dm.setDuongdan("ao-so-mi"); sp.setDanhmuc(dm);
        sp.setDanhsachbienthe(List.of(items)); for (var item : items) item.setSanpham(sp);
        return sp;
    }
    BienTheSanPham variant(long price, int stock) {
        var v = new BienTheSanPham(); v.setGiaban(BigDecimal.valueOf(price)); v.setSoluongton(stock);
        v.setTrangthai("DANG_BAN"); v.setMausac("Trắng"); v.setKichco("M"); return v;
    }
}
