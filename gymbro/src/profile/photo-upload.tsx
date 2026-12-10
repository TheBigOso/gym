/**
 * The photo flow on screen (GYM-94.4 profile picture, GYM-12 progress photos): "camera or library", the busy
 * lines, the square preview of a profile picture, and the plain words with Try again when something fails.
 * The logic is photo-core.ts createPhotoFlow; where the photo goes is photo-actions.ts.
 */

import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, type } from '@/constants/theme';

import { busy, createPhotoFlow, IDLE, type PhotoFlow, type PhotoPurpose, type PhotoSource, type PickedImage, type UploadAnswer, type UploadState } from './photo-core';
import { currentPicker, releasePicked } from './photo-actions';
import { Message, SmallButton } from './ui';

export type PhotoFlowHandle = {
  state: UploadState;
  /** The "camera or library" question is open. */
  asking: boolean;
  /** Starts: asks camera or library when the picker has both, else opens the only one. */
  begin: () => void;
  pick: (source: PhotoSource) => void;
  closeAsk: () => void;
  confirm: () => void;
  retry: () => void;
  reset: () => void;
  sources: readonly PhotoSource[];
};

/** One photo flow for a screen. `upload` is read when it runs, so it may close over the latest pose or plan. */
export function usePhotoFlow(purpose: PhotoPurpose, upload: (image: PickedImage) => Promise<UploadAnswer>, review = false): PhotoFlowHandle {
  const [state, setState] = useState<UploadState>(IDLE);
  const [asking, setAsking] = useState(false);
  // The latest upload, read when it runs; the flow is made on first use, in an event handler.
  const uploadRef = useRef(upload);
  useEffect(() => {
    uploadRef.current = upload;
  }, [upload]);
  const flowRef = useRef<PhotoFlow | null>(null);
  const flow = (): PhotoFlow =>
    (flowRef.current ??= createPhotoFlow({
      picker: currentPicker(),
      purpose,
      review,
      upload: (image) => uploadRef.current(image),
      onState: setState,
      release: releasePicked,
    }));
  // Leaving the screen frees a ready photo that was never sent.
  useEffect(() => () => flowRef.current?.reset(), []);
  const sources = currentPicker().sources;
  return {
    state,
    asking,
    sources,
    begin: () => {
      if (busy(flow().state.phase)) return;
      if (sources.length > 1) return setAsking(true);
      void flow().start(sources[0] ?? 'library');
    },
    pick: (source) => {
      setAsking(false);
      void flow().start(source);
    },
    closeAsk: () => setAsking(false),
    confirm: () => void flow().confirm(),
    retry: () => void flow().retry(),
    reset: () => {
      setAsking(false);
      flowRef.current?.reset();
    },
  };
}

const SOURCE_WORDS: Record<PhotoSource, string> = { camera: 'Take a photo', library: 'Choose from library' };

/**
 * Everything the flow shows under the button that started it. `id` prefixes every test id:
 * <id>-source (question), <id>-status (busy), <id>-review, <id>-save, <id>-again, <id>-cancel, <id>-message,
 * <id>-retry, <id>-other.
 */
export function PhotoFlowPanel({ flow, purpose, id }: { flow: PhotoFlowHandle; purpose: PhotoPurpose; id: string }) {
  const { state } = flow;
  const what = purpose === 'avatar' ? 'profile picture' : 'photo';
  return (
    <>
      {flow.asking ? (
        <View style={styles.ask} role="dialog" aria-label={`Add a ${what}`} testID={`${id}-source`}>
          <Text style={type.bodyBold}>Add a {what}</Text>
          <View style={styles.row}>
            {flow.sources.map((source) => (
              <SmallButton
                key={source}
                label={SOURCE_WORDS[source]}
                primary={source === 'camera'}
                testID={`${id}-source-${source}`}
                style={styles.button}
                onPress={() => flow.pick(source)}
              />
            ))}
          </View>
          <SmallButton label="Cancel" accessibilityLabel={`Cancel adding a ${what}`} testID={`${id}-source-cancel`} onPress={flow.closeAsk} />
        </View>
      ) : null}
      {busy(state.phase) ? (
        <View style={styles.status} accessibilityLiveRegion="polite" aria-busy testID={`${id}-status`}>
          <ActivityIndicator color={colors.accent} />
          <Text style={[type.body, styles.grow]}>{state.message}</Text>
        </View>
      ) : null}
      {state.phase === 'review' && state.image ? (
        <View style={styles.ask} role="dialog" aria-label="Save this picture?" testID={`${id}-review`}>
          <View style={styles.reviewRow}>
            <Image
              source={{ uri: state.image.uri }}
              style={purpose === 'avatar' ? styles.reviewCircle : styles.reviewPhoto}
              accessibilityLabel={purpose === 'avatar' ? 'Your new profile picture, cropped to a square' : 'Your new photo'}
              accessibilityIgnoresInvertColors
              testID={`${id}-review-image`}
            />
            <Text style={[type.small, styles.grow]}>{state.message}</Text>
          </View>
          <View style={styles.row}>
            <SmallButton label="Save picture" primary testID={`${id}-save`} style={styles.button} onPress={flow.confirm} />
            <SmallButton label="Choose another" testID={`${id}-again`} style={styles.button} onPress={flow.begin} />
          </View>
          <SmallButton label="Cancel" accessibilityLabel={`Cancel, keep the ${what} you have`} testID={`${id}-cancel`} onPress={flow.reset} />
        </View>
      ) : null}
      {state.phase === 'saved' || state.phase === 'failed' || (state.phase === 'idle' && state.message) ? (
        <Message text={state.message} tone={state.phase === 'failed' ? 'warn' : 'info'} testID={`${id}-message`} />
      ) : null}
      {state.phase === 'failed' && (state.canRetry || state.otherSource) ? (
        <View style={styles.row}>
          {state.canRetry ? <SmallButton label="Try again" primary testID={`${id}-retry`} onPress={flow.retry} /> : null}
          {state.otherSource ? (
            <SmallButton
              label={state.otherSource === 'library' ? 'Choose from library instead' : 'Take a photo instead'}
              testID={`${id}-other`}
              onPress={() => state.otherSource && flow.pick(state.otherSource)}
            />
          ) : null}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  ask: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.background },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  grow: { flex: 1, minWidth: 0 },
  // Two buttons side by side when they fit, one under the other on a narrow phone.
  button: { flexGrow: 1, flexBasis: 150 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
  },
  reviewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  reviewCircle: { width: 96, height: 96, borderRadius: radius.full, borderWidth: 2, borderColor: colors.accent },
  reviewPhoto: { width: 96, height: 128, borderRadius: radius.md },
});
