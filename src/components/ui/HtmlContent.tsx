/**
 * HtmlContent Component
 * Renders HTML/rich text content with proper styling
 * Falls back to plain text if no HTML detected
 *
 * Features:
 * - Automatic HTML detection
 * - Theme-aware styling
 * - Proper typography scaling
 * - Accessibility support with selectable text
 */

import { useMemo, memo } from "react";
import { Text, useWindowDimensions, StyleProp, TextStyle } from "react-native";
import RenderHtml, { defaultSystemFonts, MixedStyleRecord } from "react-native-render-html";

import { useStyles } from "@/styles";
import { containsHtml } from "@/utils";

// Constants for layout calculations
const CONTENT_HORIZONTAL_PADDING = 80;
const DEFAULT_FONT_SIZE = 15;
const DEFAULT_LINE_HEIGHT_MULTIPLIER = 1.5;

export interface HtmlContentProps {
  /** HTML or plain text content to render */
  content: string;
  /** Custom text style for plain text fallback */
  textStyle?: StyleProp<TextStyle>;
  /** Font size for the content (default: 15) */
  fontSize?: number;
  /** Line height multiplier (default: 1.5) */
  lineHeight?: number;
  /** Whether the text should be selectable (default: true) */
  selectable?: boolean;
  /** Test ID for testing purposes */
  testID?: string;
}

/**
 * Creates memoized tag styles for HTML rendering
 * Extracted to improve readability and enable reuse
 */
function useTagStyles(
  colors: ReturnType<typeof useStyles>["colors"],
  fontSize: number,
  lineHeight: number
): MixedStyleRecord {
  return useMemo(
    () => ({
      body: {
        color: colors.text,
        fontSize,
        lineHeight: fontSize * lineHeight,
        fontFamily: defaultSystemFonts[0],
      },
      p: {
        marginTop: 0,
        marginBottom: 8,
      },
      strong: {
        fontWeight: "600" as const,
      },
      b: {
        fontWeight: "600" as const,
      },
      em: {
        fontStyle: "italic" as const,
      },
      i: {
        fontStyle: "italic" as const,
      },
      ul: {
        marginTop: 4,
        marginBottom: 8,
        paddingLeft: 0,
      },
      ol: {
        marginTop: 4,
        marginBottom: 8,
        paddingLeft: 0,
      },
      li: {
        marginBottom: 4,
      },
      a: {
        color: colors.primary,
        textDecorationLine: "underline" as const,
      },
      h1: {
        fontSize: fontSize + 6,
        fontWeight: "700" as const,
        marginTop: 12,
        marginBottom: 8,
        color: colors.text,
      },
      h2: {
        fontSize: fontSize + 4,
        fontWeight: "600" as const,
        marginTop: 10,
        marginBottom: 6,
        color: colors.text,
      },
      h3: {
        fontSize: fontSize + 2,
        fontWeight: "600" as const,
        marginTop: 8,
        marginBottom: 4,
        color: colors.text,
      },
      blockquote: {
        borderLeftWidth: 3,
        borderLeftColor: colors.border,
        paddingLeft: 12,
        marginLeft: 0,
        marginVertical: 8,
        fontStyle: "italic" as const,
        color: colors.textSecondary,
      },
    }),
    [colors.text, colors.primary, colors.border, colors.textSecondary, fontSize, lineHeight]
  );
}

function HtmlContentComponent({
  content,
  textStyle,
  fontSize = DEFAULT_FONT_SIZE,
  lineHeight = DEFAULT_LINE_HEIGHT_MULTIPLIER,
  selectable = true,
  testID,
}: HtmlContentProps) {
  const { colors } = useStyles();
  const { width } = useWindowDimensions();

  // Memoize HTML detection - only re-compute when content changes
  const isHtml = useMemo(() => containsHtml(content), [content]);

  // Get memoized tag styles
  const tagsStyles = useTagStyles(colors, fontSize, lineHeight);

  // Memoize content width calculation
  const contentWidth = useMemo(() => width - CONTENT_HORIZONTAL_PADDING, [width]);

  // Memoize source object to prevent unnecessary re-renders
  const htmlSource = useMemo(() => ({ html: content }), [content]);

  // Memoize default text props
  const defaultTextProps = useMemo(() => ({ selectable }), [selectable]);

  // Plain text fallback when no HTML is detected
  if (!isHtml) {
    return (
      <Text
        style={[
          {
            color: colors.text,
            fontSize,
            lineHeight: fontSize * lineHeight,
          },
          textStyle,
        ]}
        testID={testID}
        selectable={selectable}
        accessibilityRole="text"
      >
        {content}
      </Text>
    );
  }

  // Render HTML content with RenderHtml
  return (
    <RenderHtml
      contentWidth={contentWidth}
      source={htmlSource}
      tagsStyles={tagsStyles}
      defaultTextProps={defaultTextProps}
      enableExperimentalMarginCollapsing
    />
  );
}

// Memoize the component to prevent unnecessary re-renders
export const HtmlContent = memo(HtmlContentComponent);

export default HtmlContent;
