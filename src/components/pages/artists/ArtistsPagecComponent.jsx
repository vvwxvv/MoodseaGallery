"use client";

import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { LanguageContext } from "@/components/contexts/LanguageContext";
import { DeviceContext } from "@/components/contexts/DeviceContext";
import { useReverseTheme } from "@/hooks/useReverseTheme";
import AlertInfo from "@/components/alerts/AlertInfo";
import useArtistListData from "@/components/pages/artists/hooks/useArtistListData";
import { useArtistHoverImage } from "@/components/pages/artists/hooks/useArtistHoverImage";
import { useRandomArtworkImage } from "@/components/pages/artists/hooks/useRandomArtworkImage";

// ============================================================================
// UI CONFIGURATION
// ============================================================================
const CONFIG = {
  // ── Single font family for the whole page — identical to the About page body ──
  FONT_FAMILY: "'AvenirNext-Regular', 'PingFang-Regular', sans-serif",

  PAGE: {
    PADDING_HORIZONTAL: 50,
    PADDING_HORIZONTAL_MOBILE: 20,
    PADDING_TOP_DESKTOP:10,
    PADDING_TOP_MOBILE: 24,
    PADDING_BOTTOM: 120,
    OFFSET_TOP: -10,
  },

  HEADING: {
    FONT_SIZE_DESKTOP: "24px",
    FONT_SIZE_MOBILE: "20px",
    FONT_WEIGHT: 500,
    LETTER_SPACING: "0.01em",
    OFFSET_LEFT: 28,
    OFFSET_TOP: 50,
    OFFSET_LEFT_MOBILE: 0,
    OFFSET_TOP_MOBILE: 0,
    ALIGN: "left",
    OFFSET_RIGHT: 0,
    TO_LIST_GAP_DESKTOP: 70,
    TO_LIST_GAP_MOBILE: 40,
  },

  LIST: {
    COLUMN_WIDTH: "46%",
    OFFSET_TOP: 0,
    ITEM_GAP_DESKTOP: 10,
    ITEM_GAP_MOBILE: 7,
    ITEM_FONT_SIZE_DESKTOP: "15px",
    ITEM_FONT_SIZE_MOBILE: "13px",
    ITEM_FONT_WEIGHT: 400, // idle → regular
    ITEM_FONT_WEIGHT_HOVER: 700, // hover / active → whole name goes bolder
    ITEM_LINE_HEIGHT: 1.4,
    ITEM_LETTER_SPACING: "0.02em",
    // Black in every state — no underline, weight is the only hover cue.
    ITEM_COLOR: "#000000",
    ITEM_COLOR_ACTIVE: "#000000", // hover / active — explicit black (ignores theme)
  },

  PREVIEW: {
    COLUMN_WIDTH: "54%",
    MAX_WIDTH: 450,
    FALLBACK_ASPECT_RATIO: 0.8,
    MIN_ASPECT_RATIO: 0.5,
    MAX_ASPECT_RATIO: 1.6,
    STICKY_TOP: 90,
    OFFSET_TOP: 0,
    // Image-box background is the PAGE colour (white in the default light
    // theme) — never a grey tint, so there is no grey box while a preview
    // image loads. Overridden per-page via the `bgColor` prop when available.
    PLACEHOLDER_BG: "#ffffff",
    RANDOM_ROTATE_INTERVAL_MS: 5000,
  },

  EMPTY_STATE: {
    FONT_SIZE: "13px",
    OPACITY: 0.3,
    LETTER_SPACING: "0.1em",
  },

  TEXT: {
    HEADING: { en: "Artists", cn: "艺术家" },
    EMPTY: { en: "No artists", cn: "暂无艺术家" },
    ERROR_MESSAGE: { en: "Loading Failed", cn: "加载失败" },
    RETRY_BUTTON: { en: "Retry", cn: "重试" },
    PREVIEW_FALLBACK_ALT: { en: "Artwork preview", cn: "作品预览" },
  },
};

// ============================================================================
// ✦ 加载状态背景色 — 内容区域纯白，不影响主导航栏/Logo
// ============================================================================
const LOADING_CONFIG = Object.freeze({
  BG_COLOR: "#ffffff",
});

// ============================================================================
// Helpers
// ============================================================================
const pick = (isCn, pair) => (isCn ? pair.cn : pair.en);

const toSlug = (profile) =>
  String(profile?.name || profile?._id || profile?.id || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^\p{L}\p{N}_-]/gu, "");

const resolveListColors = (themeText) => {
  const base = CONFIG.LIST.ITEM_COLOR || themeText; // black
  const active = CONFIG.LIST.ITEM_COLOR_ACTIVE || themeText; // black (hover / active)
  return { base, active };
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const HEADING_ALIGN_RIGHT = CONFIG.HEADING.ALIGN === "right";

// ============================================================================
// Artist name row
// ============================================================================
const ArtistNameRow = React.memo(function ArtistNameRow({
  profile,
  index,
  isActive,
  isMobile,
  listColors,
  fontFamily,
  onActivate,
}) {
  const handleActivate = useCallback(
    () => onActivate(profile.name),
    [onActivate, profile.name]
  );

  const rowColor = isActive ? listColors.active : listColors.base;
  const rowWeight = isActive
    ? CONFIG.LIST.ITEM_FONT_WEIGHT_HOVER
    : CONFIG.LIST.ITEM_FONT_WEIGHT;
  const itemGap = isMobile
    ? CONFIG.LIST.ITEM_GAP_MOBILE
    : CONFIG.LIST.ITEM_GAP_DESKTOP;

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: isMobile ? 0 : index * 0.04,
        duration: 0.45,
        ease: "easeOut",
      }}
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        textAlign: "center",
        marginBottom: `${itemGap}px`,
      }}
    >
      <Link
        href={`/artists/${toSlug(profile)}`}
        prefetch
        onMouseEnter={handleActivate}
        onFocus={handleActivate}
        aria-current={isActive ? "true" : undefined}
        style={{
          display: "inline-block",
          position: "relative",
          textDecoration: "none",
          color: rowColor,
          fontFamily,
          fontWeight: rowWeight,
          fontSize: isMobile
            ? CONFIG.LIST.ITEM_FONT_SIZE_MOBILE
            : CONFIG.LIST.ITEM_FONT_SIZE_DESKTOP,
          lineHeight: CONFIG.LIST.ITEM_LINE_HEIGHT,
          letterSpacing: CONFIG.LIST.ITEM_LETTER_SPACING,
          padding: "2px 2px 6px",
          outline: "none",
          WebkitTapHighlightColor: "transparent",
          transition: "color 0.2s ease, font-weight 0.15s ease",
        }}
      >
        {profile.name}
      </Link>
    </motion.li>
  );
});

// ============================================================================
// Artist list — left column
// ============================================================================
const ArtistList = React.memo(function ArtistList({
  profiles,
  activeName,
  isMobile,
  listColors,
  fontFamily,
  onActivate,
}) {
  return (
    <ul
      style={{
        width: isMobile ? "100%" : CONFIG.LIST.COLUMN_WIDTH,
        margin: 0,
        padding: 0,
        position: "relative",
        top: `${CONFIG.LIST.OFFSET_TOP}px`,
      }}
    >
      {profiles.map((profile, i) => (
        <ArtistNameRow
          key={profile.name}
          profile={profile}
          index={i}
          isActive={profile.name === activeName}
          isMobile={isMobile}
          listColors={listColors}
          fontFamily={fontFamily}
          onActivate={onActivate}
        />
      ))}
    </ul>
  );
});

// ============================================================================
// Artist preview — sticky right column
// ============================================================================
const ArtistPreview = React.memo(function ArtistPreview({
  previewImage,
  previewArtist,
  previewMeta = "",
  /** Which sequence feeds the preview — "artist_rolling" | "hover" | "artwork". */
  previewSource = "",
  /** Diagnostics: how many slides the active artist's rolling sequence has. */
  rollingCount = 0,
  previewName = "",
  /** Page background — the image box uses it so it is white (light theme),
   *  never a grey placeholder, while the image is loading. */
  bgColor = CONFIG.PREVIEW.PLACEHOLDER_BG,
  isCn,
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(
    CONFIG.PREVIEW.FALLBACK_ASPECT_RATIO
  );

  React.useEffect(() => {
    setImageFailed(false);
  }, [previewImage]);

  const handleImageError = useCallback(() => setImageFailed(true), []);

  const handleImageLoad = useCallback((e) => {
    const { naturalWidth, naturalHeight } = e.target;
    if (!naturalWidth || !naturalHeight) return;
    const ratio = clamp(
      naturalWidth / naturalHeight,
      CONFIG.PREVIEW.MIN_ASPECT_RATIO,
      CONFIG.PREVIEW.MAX_ASPECT_RATIO
    );
    setAspectRatio(ratio);
  }, []);

  const previewAlt = previewArtist?.name || pick(isCn, CONFIG.TEXT.PREVIEW_FALLBACK_ALT);

  return (
    <div
      style={{
        width: CONFIG.PREVIEW.COLUMN_WIDTH,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        position: "relative",
        top: `${CONFIG.PREVIEW.OFFSET_TOP}px`,
      }}
    >
      <div
        data-preview-source={previewSource}
        data-rolling-count={rollingCount}
        data-preview-artist={previewName}
        style={{
          position: "sticky",
          top: `${CONFIG.PREVIEW.STICKY_TOP}px`,
          width: "100%",
          maxWidth: `${CONFIG.PREVIEW.MAX_WIDTH}px`,
          aspectRatio,
          backgroundColor: bgColor,
          overflow: "hidden",
        }}
      >
        {previewImage && (
          <Link
            href={previewArtist ? `/artists/${toSlug(previewArtist)}` : "#"}
            prefetch
            aria-label={previewAlt}
            style={{ display: "block", width: "100%", height: "100%" }}
          >
            {!imageFailed && (
              <img
                key={previewImage}
                src={previewImage}
                alt={previewArtist?.name || ""}
                loading="lazy"
                decoding="async"
                draggable={false}
                onLoad={handleImageLoad}
                onError={handleImageError}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  display: "block",
                }}
              />
            )}
          </Link>
        )}
      </div>

      {/* Which artwork the preview is showing (the artist's most recent
          artwork when no hover image has been chosen). */}
      {previewMeta ? (
        <div
          style={{
            marginTop: 10,
            fontSize: 11,
            letterSpacing: ".04em",
            opacity: 0.45,
            textAlign: "center",
            maxWidth: `${CONFIG.PREVIEW.MAX_WIDTH}px`,
          }}
        >
          {previewMeta}
        </div>
      ) : null}
    </div>
  );
});

// ============================================================================
// Empty state — 只清空内容区域，主导航栏和 Logo 保持不变（它们在父级 layout 中渲染）
// ============================================================================
const EmptyState = React.memo(function EmptyState({ isCn, fontFamily, text }) {
  return (
    <p
      style={{
        fontFamily,
        fontSize: CONFIG.EMPTY_STATE.FONT_SIZE,
        color: text,
        opacity: CONFIG.EMPTY_STATE.OPACITY,
        letterSpacing: CONFIG.EMPTY_STATE.LETTER_SPACING,
        textTransform: "uppercase",
        marginTop: `${CONFIG.HEADING.TO_LIST_GAP_DESKTOP}px`,
      }}
    >
      {pick(isCn, CONFIG.TEXT.EMPTY)}
    </p>
  );
});

// ============================================================================
// 加载中 — 仅内容区域纯白，正常文档流渲染（不使用 fixed / z-index）
// 主导航栏和 Logo 由父级 layout 渲染，位于本组件之外，因此始终保持正常显示
// ============================================================================
const ArtistsListSkeleton = () => (
  <div
    style={{
      width: "100%",
      minHeight: "100vh",
      backgroundColor: LOADING_CONFIG.BG_COLOR,
    }}
  />
);

// ============================================================================
// Page component
// ============================================================================
export default function ArtistsPageComponent() {
  const { isCn } = useContext(LanguageContext);
  const { isMobile } = useContext(DeviceContext);
  // One family everywhere — same as the About page body (no role lookups).
  const fontFamily = CONFIG.FONT_FAMILY;
  const { colors } = useReverseTheme();

  const text = colors.text;
  const bg = colors.background;

  const { allProfiles, isLoading, hasError, refetch } = useArtistListData(isCn);
  const profiles = allProfiles || [];

  const [activeName, setActiveName] = useState(null);
  const { hoveredName, hoverImage, hoverIsFlagged, onHover, onLeave } = useArtistHoverImage(profiles);

  const { randomArtist, randomImage } = useRandomArtworkImage(profiles, {
    paused: !!hoveredName,
    intervalMs: CONFIG.PREVIEW.RANDOM_ROTATE_INTERVAL_MS,
  });

  const listColors = useMemo(() => resolveListColors(text), [text]);

  const handleActivate = useCallback(
    (name) => {
      setActiveName(name);
      onHover(name);
    },
    [onHover]
  );

  const handleLeave = useCallback(() => {
    setActiveName(null);
    onLeave();
  }, [onLeave]);

  const previewArtist = useMemo(() => {
    if (hoveredName) {
      return profiles.find((p) => p.name === hoveredName) || null;
    }
    return randomArtist || profiles[0] || null;
  }, [hoveredName, profiles, randomArtist]);

  // ── The preview: a chosen hover image first, else the ROLLING sequence ──
  // While a name is hovered we show that artist's chosen hover image (set on
  // Manager → Image → Artist Name Hover Image). If the artist has none, the
  // preview follows the ARTIST PAGE ROLLING sequence:
  //   `previewArtist.rolling` is the artist's images in the order saved in
  //   Manager → Image → Order → "Artist Page Order (Rolling Images)".
  // • hovering a name, no hover image → the sequence rolls, one per interval
  // • idle                            → the artist rotation above picks the
  //                                     artist and shows their sequence's #1
  // When neither exists we fall back to the old behaviour (most recent artwork
  // cover → random image), so the column is never blank.
  const rollingSlides = previewArtist?.rolling || [];
  const [rollStep, setRollStep] = useState(0);

  useEffect(() => {
    setRollStep(0);
  }, [previewArtist?.name, rollingSlides.length]);

  useEffect(() => {
    if (!hoveredName || rollingSlides.length <= 1) return undefined;
    const timer = setInterval(
      () => setRollStep((step) => (step + 1) % rollingSlides.length),
      CONFIG.PREVIEW.RANDOM_ROTATE_INTERVAL_MS
    );
    return () => clearInterval(timer);
  }, [hoveredName, rollingSlides.length]);

  const rollingSlide = rollingSlides.length
    ? rollingSlides[Math.min(rollStep, rollingSlides.length - 1)]
    : null;

  // ── A CHOSEN hover image WINS while a name is hovered ───────────────────
  // Manager → Image → Artist Name Hover Image picks ONE picture per artist:
  // that is what a visitor should see when hovering the artist's NAME. Only
  // when an artist has no chosen hover image do we fall back to the rolling
  // sequence (and, failing that, the recent-artwork / random chain), so the
  // column is never blank.
  const hoveredFlagged = !!hoveredName && !!hoverIsFlagged && !!hoverImage;
  const previewImage = hoveredFlagged
    ? hoverImage
    : rollingSlide?.cover_img_url || hoverImage || randomImage;
  const previewSource = hoveredFlagged
    ? "hover:artist_hover_image"
    : rollingSlide
    ? `artist_rolling:${rollingSlide.orderKey || ""}`
    : hoverImage
    ? "hover"
    : "artwork";

  if (isLoading) {
    return <ArtistsListSkeleton />;
  }

  if (hasError) {
    return (
      <AlertInfo
        message={pick(isCn, CONFIG.TEXT.ERROR_MESSAGE)}
        buttonText={pick(isCn, CONFIG.TEXT.RETRY_BUTTON)}
        onBack={refetch}
        isCn={isCn}
      />
    );
  }

  return (
    <div
      style={{
        backgroundColor: bg,
        color: text,
        minHeight: "100vh",
        boxSizing: "border-box",
        fontFamily,
        paddingTop: `${
          isMobile ? CONFIG.PAGE.PADDING_TOP_MOBILE : CONFIG.PAGE.PADDING_TOP_DESKTOP
        }px`,
        paddingLeft: `${
          isMobile
            ? CONFIG.PAGE.PADDING_HORIZONTAL_MOBILE
            : CONFIG.PAGE.PADDING_HORIZONTAL
        }px`,
        paddingRight: `${
          isMobile
            ? CONFIG.PAGE.PADDING_HORIZONTAL_MOBILE
            : CONFIG.PAGE.PADDING_HORIZONTAL
        }px`,
        paddingBottom: `${CONFIG.PAGE.PADDING_BOTTOM}px`,
        marginTop: `${CONFIG.PAGE.OFFSET_TOP}px`,
      }}
    >
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        style={{
          fontFamily,
          fontSize: isMobile
            ? CONFIG.HEADING.FONT_SIZE_MOBILE
            : CONFIG.HEADING.FONT_SIZE_DESKTOP,
          fontWeight: CONFIG.HEADING.FONT_WEIGHT,
          letterSpacing: CONFIG.HEADING.LETTER_SPACING,
          color: text,
          margin: 0,
          position: "relative",
          textAlign: HEADING_ALIGN_RIGHT ? "right" : "left",
          top: `${
            isMobile ? CONFIG.HEADING.OFFSET_TOP_MOBILE : CONFIG.HEADING.OFFSET_TOP
          }px`,
          left: HEADING_ALIGN_RIGHT
            ? undefined
            : `${
                isMobile
                  ? CONFIG.HEADING.OFFSET_LEFT_MOBILE
                  : CONFIG.HEADING.OFFSET_LEFT
              }px`,
          right: HEADING_ALIGN_RIGHT ? `${CONFIG.HEADING.OFFSET_RIGHT}px` : undefined,
        }}
      >
        {pick(isCn, CONFIG.TEXT.HEADING)}
      </motion.h1>

      {profiles.length === 0 ? (
        <EmptyState isCn={isCn} fontFamily={fontFamily} text={text} />
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: isMobile ? "column" : "row",
            alignItems: "flex-start",
            marginTop: `${
              isMobile
                ? CONFIG.HEADING.TO_LIST_GAP_MOBILE
                : CONFIG.HEADING.TO_LIST_GAP_DESKTOP
            }px`,
          }}
          onMouseLeave={handleLeave}
        >
          <ArtistList
            profiles={profiles}
            activeName={activeName}
            isMobile={isMobile}
            listColors={listColors}
            fontFamily={fontFamily}
            onActivate={handleActivate}
          />

          {!isMobile && (
            <ArtistPreview
              previewImage={previewImage}
              previewArtist={previewArtist}
              previewMeta={
                hoveredFlagged
                  ? ""
                  : rollingSlide
                  ? [rollingSlide.title, rollingSlide.year].filter(Boolean).join(" · ")
                  : previewArtist?.hoverMeta || ""
              }
              previewSource={previewSource}
              rollingCount={rollingSlides.length}
              previewName={previewArtist?.name || ""}
              bgColor={bg}
              isCn={isCn}
            />
          )}
        </div>
      )}
    </div>
  );
}