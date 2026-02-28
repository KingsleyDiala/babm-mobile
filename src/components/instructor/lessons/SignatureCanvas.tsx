/**
 * Signature Canvas Component
 * Canvas-based signature capture with SVG rendering and PNG export
 */

import { View, Text, Pressable, Dimensions, PanResponder } from "react-native";
import { useRef, useState, useEffect, useCallback, forwardRef, useImperativeHandle } from "react";
import * as Haptics from "expo-haptics";
import { Pen, RotateCcw } from "lucide-react-native";
import Svg, { Path, G } from "react-native-svg";
import { captureRef } from "react-native-view-shot";

import { useStyles } from "@/styles";
import { useScreenStyles } from "./styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Signature canvas dimensions (matching admin panel: 600x170)
export const SIGNATURE_WIDTH = SCREEN_WIDTH - 48;
export const SIGNATURE_HEIGHT = 170;

export interface SignatureCanvasRef {
  captureAsPng: () => Promise<string | null>;
  hasSignature: () => boolean;
}

interface SignatureCanvasProps {
  onSave: (paths: string) => void;
  onClear: () => void;
  onSigningStart?: () => void;
  onSigningEnd?: () => void;
  placeholderText: string;
  labelText: string;
}

const SignatureCanvas = forwardRef<SignatureCanvasRef, SignatureCanvasProps>(
  function SignatureCanvas(
    { onSave, onClear, onSigningStart, onSigningEnd, placeholderText, labelText },
    ref
  ) {
    const styles = useScreenStyles();
    const { colors } = useStyles();
    const [paths, setPaths] = useState<string[]>([]);
    const [currentPath, setCurrentPath] = useState<string>("");
    const currentPathRef = useRef<string>("");
    const pathsRef = useRef<string[]>([]);
    const canvasViewRef = useRef<View>(null);

    // Expose capture method via ref
    useImperativeHandle(ref, () => ({
      captureAsPng: async () => {
        if (!canvasViewRef.current || pathsRef.current.length === 0) {
          return null;
        }
        try {
          const uri = await captureRef(canvasViewRef, {
            format: "png",
            quality: 1,
            result: "data-uri",
          });
          return uri;
        } catch {
          return null;
        }
      },
      hasSignature: () => pathsRef.current.length > 0,
    }));

    // Keep refs in sync with callbacks
    const onSigningStartRef = useRef(onSigningStart);
    const onSigningEndRef = useRef(onSigningEnd);
    const onSaveRef = useRef(onSave);

    useEffect(() => {
      onSigningStartRef.current = onSigningStart;
      onSigningEndRef.current = onSigningEnd;
      onSaveRef.current = onSave;
    }, [onSigningStart, onSigningEnd, onSave]);

    // Create panResponder once and use refs for callbacks
    const panResponder = useRef(
      PanResponder.create({
        // Capture touch events immediately
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        // Prevent parent from stealing touch
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (evt) => {
          onSigningStartRef.current?.();
          const { locationX, locationY } = evt.nativeEvent;
          const newPath = `M ${locationX.toFixed(1)} ${locationY.toFixed(1)}`;
          currentPathRef.current = newPath;
          setCurrentPath(newPath);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          // Clamp to canvas bounds
          const x = Math.max(0, Math.min(locationX, SIGNATURE_WIDTH));
          const y = Math.max(0, Math.min(locationY, SIGNATURE_HEIGHT));
          const newPath = `${currentPathRef.current} L ${x.toFixed(1)} ${y.toFixed(1)}`;
          currentPathRef.current = newPath;
          setCurrentPath(newPath);
        },
        onPanResponderRelease: () => {
          onSigningEndRef.current?.();
          if (currentPathRef.current && currentPathRef.current.includes("L")) {
            const completedPath = currentPathRef.current;
            pathsRef.current = [...pathsRef.current, completedPath];
            setPaths([...pathsRef.current]);
            // Notify parent of saved signature
            onSaveRef.current(pathsRef.current.join(" "));
          }
          currentPathRef.current = "";
          setCurrentPath("");
        },
        onPanResponderTerminate: () => {
          onSigningEndRef.current?.();
          if (currentPathRef.current && currentPathRef.current.includes("L")) {
            const completedPath = currentPathRef.current;
            pathsRef.current = [...pathsRef.current, completedPath];
            setPaths([...pathsRef.current]);
            onSaveRef.current(pathsRef.current.join(" "));
          }
          currentPathRef.current = "";
          setCurrentPath("");
        },
      })
    ).current;

    const handleClear = useCallback(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      pathsRef.current = [];
      setPaths([]);
      setCurrentPath("");
      currentPathRef.current = "";
      onClear();
    }, [onClear]);

    return (
      <View style={styles.signatureContainer}>
        <View style={styles.signatureCanvasWrapper}>
          <View
            ref={canvasViewRef}
            collapsable={false}
            {...panResponder.panHandlers}
            style={[styles.signatureCanvas, { width: SIGNATURE_WIDTH, height: SIGNATURE_HEIGHT }]}
          >
            <Svg width={SIGNATURE_WIDTH} height={SIGNATURE_HEIGHT}>
              <G>
                {paths.map((path, index) => (
                  <Path
                    key={`path-${index}`}
                    d={path}
                    stroke="#000"
                    strokeWidth={2.5}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {currentPath && (
                  <Path
                    d={currentPath}
                    stroke="#000"
                    strokeWidth={2.5}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </G>
            </Svg>

            {/* Placeholder text when empty */}
            {paths.length === 0 && !currentPath && (
              <View style={styles.signaturePlaceholder}>
                <Pen size={24} color={colors.textSecondary} />
                <Text style={styles.signaturePlaceholderText}>{placeholderText}</Text>
              </View>
            )}
          </View>

          {/* Clear button */}
          {paths.length > 0 && (
            <Pressable
              style={styles.signatureClearButton}
              onPress={handleClear}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <RotateCcw size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        <Text style={styles.signatureLabel}>{labelText}</Text>
      </View>
    );
  }
);

export default SignatureCanvas;
