package com.aitutor.backend.helpers;

import com.aitutor.backend.exceptions.InvalidRequestException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Жёсткая проверка SVG: валидный безопасный файл проходит; DOCTYPE, исполняемые элементы,
 * on*-обработчики и внешние ссылки (href/xlink:href, url() в стилях) отвергают файл целиком.
 */
class SvgSanitizerTest {

    private static void validate(String svg) {
        SvgSanitizer.validate(svg.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void plainSvg_passes() {
        assertThatCode(() -> validate("""
                <?xml version="1.0" encoding="UTF-8"?>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
                  <rect x="0" y="0" width="10" height="10" fill="#4f46e5"/>
                  <circle cx="5" cy="5" r="2" style="fill: url(#grad)"/>
                  <defs><linearGradient id="grad"><stop offset="0" stop-color="#fff"/></linearGradient></defs>
                </svg>
                """)).doesNotThrowAnyException();
    }

    @Test
    void svgWithoutXmlDeclaration_passes() {
        assertThatCode(() -> validate("<svg xmlns=\"http://www.w3.org/2000/svg\"><rect/></svg>"))
                .doesNotThrowAnyException();
    }

    @Test
    void internalHref_passes() {
        assertThatCode(() -> validate("""
                <svg xmlns="http://www.w3.org/2000/svg">
                  <a href="#part"><text>Раздел</text></a>
                  <use href="#shape"/>
                  <use xlink:href="#shape" xmlns:xlink="http://www.w3.org/1999/xlink"/>
                </svg>
                """)).doesNotThrowAnyException();
    }

    @Test
    void embeddedDataImage_passes() {
        assertThatCode(() -> validate("""
                <svg xmlns="http://www.w3.org/2000/svg">
                  <image href="data:image/png;base64,iVBORw0KGgo="/>
                </svg>
                """)).doesNotThrowAnyException();
    }

    @ParameterizedTest
    @NullAndEmptySource
    void emptyOrNull_rejected(byte[] bytes) {
        assertThatThrownBy(() -> SvgSanitizer.validate(bytes)).isInstanceOf(InvalidRequestException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "<html><body>not svg</body></html>",
            "<rect/>",
            "<?xml version=\"1.0\"?><circle xmlns=\"http://www.w3.org/2000/svg\"/>",
            "просто текст",
    })
    void rootIsNotSvg_rejected(String content) {
        assertThatThrownBy(() -> validate(content)).isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void brokenXml_rejected() {
        assertThatThrownBy(() -> validate("<svg><unclosed>")).isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void doctype_rejected() {
        assertThatThrownBy(() -> validate("""
                <!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
                <svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>
                """)).isInstanceOf(InvalidRequestException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "<svg><script>alert(1)</script></svg>",
            "<svg><foreignObject><div>x</div></foreignObject></svg>",
            "<svg><iframe src=\"x\"/></svg>",
            "<svg><embed src=\"x\"/></svg>",
            "<svg><object data=\"x\"/></svg>",
    })
    void forbiddenElements_rejected(String content) {
        assertThatThrownBy(() -> validate(content)).isInstanceOf(InvalidRequestException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "<svg onload=\"alert(1)\"><rect/></svg>",
            "<svg><rect onclick=\"alert(1)\"/></svg>",
            "<svg><rect onMouseOver=\"alert(1)\"/></svg>",
    })
    void eventHandlers_rejected(String content) {
        assertThatThrownBy(() -> validate(content)).isInstanceOf(InvalidRequestException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "<svg><a href=\"javascript:alert(1)\"><text>x</text></a></svg>",
            "<svg><a href=\"https://evil.example\"><text>x</text></a></svg>",
            "<svg><use href=\"https://evil.example/x.svg#s\"/></svg>",
            "<svg><image href=\"http://evil.example/x.png\"/></svg>",
    })
    void externalHref_rejected(String content) {
        assertThatThrownBy(() -> validate(content)).isInstanceOf(InvalidRequestException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "<svg><rect style=\"fill: url(https://evil.example)\"/></svg>",
            "<svg><rect style=\"fill: url(http://evil.example/x.png)\"/></svg>",
            "<svg><style>rect { fill: url(https://evil.example); }</style></svg>",
            "<svg><style>@import 'https://evil.example';</style></svg>",
    })
    void externalCssUrls_rejected(String content) {
        assertThatThrownBy(() -> validate(content)).isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void dangerousContentAfterFirstKilobyte_rejected() {
        // Вредоносный кусок за пределами «снифа» детектора — санитайзер разбирает файл целиком.
        StringBuilder svg = new StringBuilder("<svg xmlns=\"http://www.w3.org/2000/svg\">");
        svg.append("<rect/>".repeat(200));
        svg.append("<script>alert(1)</script>");
        svg.append("</svg>");
        assertThatThrownBy(() -> validate(svg.toString())).isInstanceOf(InvalidRequestException.class);
    }
}
