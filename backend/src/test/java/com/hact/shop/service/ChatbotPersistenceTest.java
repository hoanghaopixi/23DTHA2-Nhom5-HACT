package com.hact.shop.service;

import com.hact.shop.entity.*;
import com.hact.shop.repository.*;
import com.hact.shop.exception.NghiepVuException;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ChatbotPersistenceTest {
    final HoiThoaiChatbotRepository chats = mock(HoiThoaiChatbotRepository.class);
    final TinNhanChatbotRepository messages = mock(TinNhanChatbotRepository.class);
    final SanPhamRepository products = mock(SanPhamRepository.class);
    final BienTheSanPhamRepository variants = mock(BienTheSanPhamRepository.class);
    final SessionService sessions = mock(SessionService.class);
    final GeminiDataFilterService filter = mock(GeminiDataFilterService.class);
    final ChatbotTuVanService service = new ChatbotTuVanService(chats, messages, products, variants, sessions,
            filter, null, null, null);
    final HoiThoaiChatbot chat = new HoiThoaiChatbot();
    final SanPham product = new SanPham();
    final BienTheSanPham variant = new BienTheSanPham();

    ChatbotPersistenceTest() {
        product.setMamau("SP01");
        variant.setMasku("SP01-M"); variant.setSanpham(product);
        when(variants.findByMaskuIgnoreCase("SP01-M")).thenReturn(Optional.of(variant));
        when(products.findByMamau("SP01")).thenReturn(Optional.of(product));
        when(chats.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
        chat.setMahoithoai(1L); chat.setMaphien("guest");
        when(chats.findById(1L)).thenReturn(Optional.of(chat));
    }

    @Test void canonicalSkuAndProductOnlySwitchRoundTrip() {
        var context = service.applyProductContext(chat, "sp01", "SP01-M");
        assertNull(chat.getMamau()); assertEquals("SP01-M", chat.getMasku());
        var result = new HashMap<String, Object>(); context.addCodes(result);
        assertEquals(Map.of("mamau", "SP01", "masku", "SP01-M"), result);
        service.applyProductContext(chat, "SP01", null);
        assertEquals("SP01", chat.getMamau()); assertNull(chat.getMasku());
        assertEquals(product, service.applyProductContext(chat, null, null).product());
    }

    @Test void legacyPairPrefersSkuEvenWhenProductIsStale() {
        chat.setMamau("STALE"); chat.setMasku("SP01-M");
        var res = service.getConversationForCustomer(null, "guest", 1L);
        assertEquals("SP01", res.get("mamau")); assertEquals("SP01-M", res.get("masku"));
        assertEquals("STALE", chat.getMamau());
    }

    @Test void invalidCodesNeverOverwriteExistingContext() {
        chat.setMamau("SP01");
        assertThrows(NghiepVuException.class, () -> service.applyProductContext(chat, "OTHER", "SP01-M"));
        assertThrows(NghiepVuException.class, () -> service.applyProductContext(chat, null, "missing"));
        assertThrows(NghiepVuException.class, () -> service.applyProductContext(chat, "missing", null));
        assertEquals("SP01", chat.getMamau()); assertNull(chat.getMasku());
    }

    @Test void onlyMatchingCustomerCanAdoptAndGuestAccessThenEnds() {
        var customer = new NguoiDung(); customer.setManguoidung(4L); customer.setHoten("An");
        assertFalse(service.canAccessConversation(customer, "other", chat));
        assertSame(chat, service.resolveOrCreateConversation(1L, customer, "guest"));
        assertNull(chat.getMaphien()); assertEquals(4L, chat.getManguoidung());
        assertFalse(service.canAccessConversation(null, "guest", chat));
        var fresh = service.resolveOrCreateConversation(null, customer, "guest");
        assertNull(fresh.getTenkhach()); assertNull(fresh.getLienhe()); assertNull(fresh.getMaphien());
    }

    @Test void staffCannotAccidentallyAdoptGuest() {
        var staff = new NguoiDung(); staff.setManguoidung(7L);
        when(sessions.hasRole(staff, "QUAN_TRI", "NHAN_VIEN")).thenReturn(true);
        assertSame(chat, service.resolveOrCreateConversation(1L, staff, "other"));
        assertNull(chat.getManguoidung()); assertEquals("guest", chat.getMaphien());
    }

    @Test void modelOnlyStaffViewDoesNotInventSelectionOrCountRetiredStock() {
        chat.setMamau("SP01"); product.setTrangthai("DANG_BAN");
        variant.setTrangthai("DANG_BAN"); variant.setSoluongton(3); variant.setGiaban(java.math.BigDecimal.TEN);
        var retired = new BienTheSanPham(); retired.setTrangthai("NGUNG_BAN"); retired.setSoluongton(20);
        retired.setGiaban(java.math.BigDecimal.ONE); product.setDanhsachbienthe(List.of(retired, variant));
        var actor = new NguoiDung();
        var users = mock(NguoiDungRepository.class);
        when(sessions.resolveUser("staff")).thenReturn(Optional.of(actor));
        when(sessions.hasRole(actor, "QUAN_TRI", "NHAN_VIEN")).thenReturn(true);
        when(chats.findAllByOrderByNgaycapnhatDescMahoithoaiDesc()).thenReturn(List.of(chat));
        var staff = new HoiThoaiNhanVienService(chats, messages, users, null, sessions, filter, service);
        var rows = staff.listConversationsForStaff("staff", "ALL", "");
        var card = (Map<?,?>) rows.get(0).get("sanPham");
        assertNull(card.get("sku")); assertNull(card.get("color")); assertNull(card.get("size"));
        assertEquals(java.math.BigDecimal.TEN, card.get("price")); assertEquals(3, card.get("stock"));
    }

    @Test void publicStatusUsesTextKeyAndRespectsCustomizedGreeting() {
        var config = mock(CauHinhHeThongRepository.class);
        var status = new ChatbotTrangThaiService(config, chats, mock(GeminiApiClientService.class), sessions);
        assertEquals("Bạn cần tư vấn gì?", status.getPublicStatus().get("loiChao"));
        var greeting = new CauHinhHeThong(); greeting.setKhoacauhinh("CHATBOT_LOI_CHAO");
        greeting.setGiatri("Chào An"); when(config.findById(greeting.getKhoacauhinh())).thenReturn(Optional.of(greeting));
        assertEquals("Chào An", status.getPublicStatus().get("loiChao"));
        assertEquals("Trợ lý đang tạm dừng. Bạn có thể nhắn cho nhân viên.", status.getPausedNoticeMessage());
    }

    @Test void handoffOmitsDefaultProfileValuesButKeepsExplicitAlternate() {
        var owner = new NguoiDung(); owner.setManguoidung(4L); owner.setHoten("An");
        owner.setEmail("an@example.org"); chat.setManguoidung(4L); chat.setMaphien(null);
        chat.setTenkhach("Nickname"); chat.setLienhe("alternate");
        when(sessions.resolveUser("customer")).thenReturn(Optional.of(owner));
        var staff = new HoiThoaiNhanVienService(chats, messages, null, null, sessions, filter, service);
        var body = Map.<String,Object>of("mahoithoai", 1, "tenkhach", "An", "lienhe", "an@example.org");
        staff.handoffToStaff("customer", null, body);
        assertNull(chat.getTenkhach()); assertNull(chat.getLienhe());
        owner.setSodienthoai("0901234567");
        staff.handoffToStaff("customer", null, body);
        assertEquals("an@example.org", chat.getLienhe());
        staff.handoffToStaff("customer", null, Map.of("mahoithoai", 1));
        assertEquals("an@example.org", chat.getLienhe());
    }

    @Test void handoffPreservesContactAndStoresReasonOnlyOnce() {
        var staff = new HoiThoaiNhanVienService(chats, messages, null, null, sessions, filter, service);
        when(filter.sanitizeTextForModel("Tư vấn", 250)).thenReturn("Tư vấn");
        var payload = Map.<String,Object>of("mahoithoai", 1, "mamau", "SP01", "masku", "SP01-M",
                "lydochuyen", "Tư vấn", "lienhe", "alternate", "tenkhach", "An");
        var result = staff.handoffToStaff(null, "guest", payload);
        staff.handoffToStaff(null, "guest", payload);
        assertEquals("SP01", result.get("mamau")); assertNull(chat.getMamau());
        assertEquals("alternate", chat.getLienhe()); assertEquals("An", chat.getTenkhach());
        assertEquals("Tư vấn", chat.getLydochuyen());
        var message = ArgumentCaptor.forClass(TinNhanChatbot.class);
        verify(messages).saveAndFlush(message.capture()); assertEquals("HE_THONG", message.getValue().getNguoigui());
    }
}
