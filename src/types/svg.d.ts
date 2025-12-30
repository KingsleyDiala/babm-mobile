/**
 * SVG Module Declaration
 * Allows importing SVG files as React components using react-native-svg-transformer
 */

declare module "*.svg" {
  import { SvgProps } from "react-native-svg";
  const content: React.FC<SvgProps>;
  export default content;
}
