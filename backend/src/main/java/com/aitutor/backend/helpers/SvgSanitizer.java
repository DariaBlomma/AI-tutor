package com.aitutor.backend.helpers;

import com.aitutor.backend.exceptions.InvalidRequestException;
import org.xml.sax.Attributes;
import org.xml.sax.SAXException;
import org.xml.sax.helpers.DefaultHandler;

import javax.xml.XMLConstants;
import javax.xml.parsers.ParserConfigurationException;
import javax.xml.parsers.SAXParser;
import javax.xml.parsers.SAXParserFactory;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Жёсткая проверка загружаемого SVG: файл разбирается SAX-парсером в безопасной конфигурации,
 * ни один элемент не строится в памяти как разметка — правила применяются при чтении.
 * Разрешено: только корень svg; запрет DOCTYPE (и внешних сущностей вместе с ним),
 * script/foreignObject/embed/object/iframe и аналогов, on*-обработчиков, внешних ссылок
 * в href/xlink:href (только #id и data:image/*), url(...) в стилях — только внутренние (#id).
 * Любое нарушение — InvalidRequestException: файл целиком отвергается, ничего не вырезаем.
 */
public final class SvgSanitizer {

    /** Элементы, которым в выдаваемом SVG делать нечего (исполняемое или вложенное содержимое). */
    private static final Set<String> FORBIDDEN_ELEMENTS = Set.of(
            "script", "foreignObject", "iframe", "embed", "object", "applet", "handler", "listener", "audio", "video");

    private static final String HREF = "href";
    private static final String XLINK_HREF = "xlink:href";
    /** data:image/… — только картинки, встраиваемые внутрь SVG; data:text/html запрещён. */
    private static final String DATA_IMAGE_PREFIX = "data:image/";
    /** url(...) в атрибутах style и внутри <style>; допустимы только внутренние ссылки url(#id). */
    private static final Pattern CSS_URL = Pattern.compile("(?i)url\\(\\s*(['\"]?)(.*?)\\1\\s*\\)");

    private static final String ROOT_MUST_BE_SVG = "Файл должен быть SVG-картинкой (корневой элемент <svg>).";
    private static final String UNSAFE_CONTENT = "SVG содержит небезопасные элементы или ссылки и не может быть загружен.";
    private static final String CSS_IMPORT = "@import";

    private SvgSanitizer() {
    }

    /** Проверяет SVG целиком; нарушение — InvalidRequestException с общей причиной. */
    public static void validate(byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            throw new InvalidRequestException(ROOT_MUST_BE_SVG);
        }
        SAXParser parser = secureParser();
        try {
            parser.parse(new ByteArrayInputStream(bytes), new CheckingHandler());
        } catch (SAXException | IOException e) {
            // Не-XML файл, сломанная разметка или запрещённый DOCTYPE — всё это «не SVG».
            throw new InvalidRequestException(ROOT_MUST_BE_SVG);
        }
    }

    private static SAXParser secureParser() {
        SAXParserFactory factory = SAXParserFactory.newInstance();
        factory.setNamespaceAware(true);
        try {
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            // DOCTYPE запрещён целиком: вместе с ним отпадают внешние сущности и XML-бомбы.
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
            factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
        } catch (ParserConfigurationException | SAXException e) {
            throw new IllegalStateException("Не удалось настроить XML-парсер для проверки SVG", e);
        }
        try {
            return factory.newSAXParser();
        } catch (ParserConfigurationException | SAXException e) {
            throw new IllegalStateException("Не удалось создать XML-парсер для проверки SVG", e);
        }
    }

    private static final class CheckingHandler extends DefaultHandler {

        private int depth = 0;
        private boolean rootChecked = false;
        private final StringBuilder styleText = new StringBuilder();
        private boolean insideStyle = false;

        @Override
        public void startElement(String uri, String localName, String qName, Attributes attributes) throws SAXException {
            if (depth == 0 && !rootChecked) {
                rootChecked = true;
                if (!"svg".equalsIgnoreCase(localName)) {
                    throw new SAXException(ROOT_MUST_BE_SVG);
                }
            }
            depth++;
            if (FORBIDDEN_ELEMENTS.contains(localName)) {
                throw new SAXException(UNSAFE_CONTENT);
            }
            if ("style".equals(localName)) {
                insideStyle = true;
                styleText.setLength(0);
            }
            for (int i = 0; i < attributes.getLength(); i++) {
                checkAttribute(attributes.getLocalName(i), attributes.getValue(i));
            }
        }

        @Override
        public void characters(char[] ch, int start, int length) {
            if (insideStyle) {
                styleText.append(ch, start, length);
            }
        }

        @Override
        public void endElement(String uri, String localName, String qName) throws SAXException {
            depth--;
            if ("style".equals(localName)) {
                insideStyle = false;
                checkCssUrls(styleText.toString());
                styleText.setLength(0);
            }
        }

        private void checkAttribute(String name, String value) throws SAXException {
            String lower = name.toLowerCase(Locale.ROOT);
            if (lower.startsWith("on") && lower.length() > 2) {
                throw new SAXException(UNSAFE_CONTENT);
            }
            if (HREF.equals(lower) || XLINK_HREF.equals(lower)) {
                checkHref(value);
            }
            if ("style".equals(lower)) {
                checkCssUrls(value);
            }
        }

        /** Ссылка допустима, только если она внутренняя (#id) или встроенная data:image. */
        private static void checkHref(String value) throws SAXException {
            String trimmed = value.trim();
            if (trimmed.isEmpty() || trimmed.startsWith("#") || trimmed.startsWith(DATA_IMAGE_PREFIX)) {
                return;
            }
            throw new SAXException(UNSAFE_CONTENT);
        }

        /** В стилях допустимы только внутренние ссылки url(#id); @import (внешние стили) запрещён. */
        private static void checkCssUrls(String css) throws SAXException {
            if (css.toLowerCase(Locale.ROOT).contains(CSS_IMPORT)) {
                throw new SAXException(UNSAFE_CONTENT);
            }
            Matcher matcher = CSS_URL.matcher(css);
            while (matcher.find()) {
                String target = matcher.group(2).trim();
                if (!target.startsWith("#") && !target.isEmpty()) {
                    throw new SAXException(UNSAFE_CONTENT);
                }
            }
        }
    }
}
