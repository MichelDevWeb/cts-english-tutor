import {
  ApiError,
  titleFromFileName,
  type UnitOption,
  type UploadFile,
} from "@cts/shared";
import * as Crypto from "expo-crypto";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Camera, FileUp, ImagePlus, Sparkles, Trash2 } from "../../../components/icons";
import { useToast } from "../../../components/motion";
import { FormField, ProButton, ProCard, ProScreen } from "../../../components/pro-ui";
import { Text } from "../../../components/text";
import { api } from "../../../lib/api";
import { API_URL } from "../../../lib/config";
import { haptics } from "../../../lib/haptics";
import { t } from "../../../lib/i18n";
import { useTheme } from "../../../lib/theme";

interface PickedPage {
  id: string;
  uri: string;
  name: string;
  contentType: string;
  size: number | null;
}

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function guessImageMime(uri: string, mime?: string | null): string {
  if (mime === "image/png" || mime === "image/webp" || mime === "image/heic" || mime === "image/jpeg") {
    return mime;
  }
  const lower = uri.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".heic") || lower.endsWith(".heif")) return "image/heic";
  return "image/jpeg";
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashBytesHex(bytes: ArrayBuffer): Promise<string> {
  const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, new Uint8Array(bytes));
  return toHex(digest);
}

export default function DocumentUploadScreen() {
  const { colors, surface } = useTheme();
  const toast = useToast();

  const [kind, setKind] = useState<"images" | "pdf">("images");
  const [pages, setPages] = useState<PickedPage[]>([]);
  const [title, setTitle] = useState("");
  const [grade, setGrade] = useState(6);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [unitId, setUnitId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [uploadedId, setUploadedId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .listUnits(grade)
      .then((res) => {
        if (alive) {
          setUnits(res.units);
          setUnitId(null);
        }
      })
      .catch(() => {
        if (alive) setUnits([]);
      });
    return () => {
      alive = false;
    };
  }, [grade]);

  async function scanFromCamera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      toast.show(t.mobileTeacher.noCameraPermission, "error");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.85,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    haptics.success();
    setKind("images");
    const page: PickedPage = {
      id: `${Date.now()}-${Math.random()}`,
      uri: asset.uri,
      name: asset.fileName ?? `page-${pages.length + 1}.jpg`,
      contentType: guessImageMime(asset.uri, asset.mimeType),
      size: asset.fileSize ?? null,
    };
    setPages((cur) => [...(kind === "pdf" ? [] : cur), page]);
    if (!title) setTitle(`Tài liệu lớp ${grade}`);
  }

  async function pickImages() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.show(t.mobileTeacher.noPhotoPermission, "error");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 20,
      quality: 0.85,
    });
    if (res.canceled || res.assets.length === 0) return;
    setKind("images");
    const next: PickedPage[] = res.assets.map((asset, i) => ({
      id: `${Date.now()}-${i}-${Math.random()}`,
      uri: asset.uri,
      name: asset.fileName ?? `page-${i + 1}.jpg`,
      contentType: guessImageMime(asset.uri, asset.mimeType),
      size: asset.fileSize ?? null,
    }));
    setPages((cur) => [...(kind === "pdf" ? [] : cur), ...next]);
    if (!title && next[0]) setTitle(titleFromFileName(next[0].name) || `Tài liệu lớp ${grade}`);
  }

  async function pickPdf() {
    const res = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    setKind("pdf");
    setPages([
      {
        id: `${Date.now()}`,
        uri: asset.uri,
        name: asset.name,
        contentType: "application/pdf",
        size: asset.size ?? null,
      },
    ]);
    if (!title) setTitle(titleFromFileName(asset.name));
  }

  async function handleUpload() {
    if (pages.length === 0) {
      toast.show("Hãy chụp hoặc chọn tệp trước.", "error");
      return;
    }
    if (!title.trim()) {
      toast.show("Nhập tên tài liệu.", "error");
      return;
    }
    setBusy(true);
    setStatusText("Đang chuẩn bị tệp...");
    try {
      const prepared: { page: PickedPage; bytes: ArrayBuffer; meta: UploadFile }[] = [];
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i]!;
        setStatusText(`Đang đọc tệp ${i + 1}/${pages.length}...`);
        const fileRes = await fetch(page.uri);
        const bytes = await fileRes.arrayBuffer();
        const sha256 = await hashBytesHex(bytes);
        prepared.push({
          page,
          bytes,
          meta: { sha256, size: bytes.byteLength, contentType: page.contentType },
        });
      }

      const payload = {
        title: title.trim(),
        kind,
        gradeLevel: grade,
        unitId,
        files: prepared.map((p) => p.meta),
      };

      setStatusText("Đang tạo phiên tải lên...");
      const plan = await api.createUpload(payload);

      for (let i = 0; i < prepared.length; i++) {
        const target = plan.uploads[i]!;
        const { bytes, meta } = prepared[i]!;
        setStatusText(`Đang tải ${i + 1}/${prepared.length}...`);
        const url = target.url.startsWith("http") ? target.url : `${API_URL}${target.url}`;
        const putRes = await fetch(url, {
          method: target.method,
          headers: { ...target.headers, "content-type": meta.contentType },
          body: bytes,
        });
        if (!putRes.ok) throw new Error(`upload_failed_${putRes.status}`);
      }

      setStatusText("Đang lưu tài liệu...");
      const { document } = await api.completeUpload({ ...payload, uploadId: plan.uploadId });
      setUploadedId(document.id);
      setStatusText("");
      toast.show(t.mobileTeacher.uploadDone, "success");
    } catch (err) {
      setStatusText("");
      if (err instanceof ApiError && err.code === "duplicate") {
        toast.show(t.mobileTeacher.duplicateDoc, "error");
        const dup = err.body.document as { id?: string } | undefined;
        if (dup?.id) router.replace(`/teacher/document/${dup.id}`);
      } else {
        toast.show(t.mobileTeacher.errorGeneric, "error");
      }
    } finally {
      setBusy(false);
    }
  }

  async function runExtractionNow() {
    if (!uploadedId) return;
    setBusy(true);
    try {
      await api.startExtraction(uploadedId);
      toast.show(t.mobileTeacher.extractingStarted, "success");
      router.replace(`/teacher/document/${uploadedId}`);
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProScreen
      title={t.mobileTeacher.scanUpload}
      subtitle={t.mobileTeacher.cameraHint}
      onBack={() => router.back()}
    >
      {uploadedId ? (
        <ProCard style={{ gap: 12, alignItems: "center", padding: 24 }}>
          <Sparkles size={32} color={colors.primary} />
          <Text style={{ fontSize: 18, fontWeight: "800", color: colors.ink }}>
            {t.mobileTeacher.uploadDone}
          </Text>
          <ProButton
            label={t.mobileTeacher.extractNow}
            icon={Sparkles}
            loading={busy}
            onPress={() => void runExtractionNow()}
            style={{ width: "100%" }}
          />
          <ProButton
            label={t.mobileTeacher.viewDocument}
            variant="secondary"
            onPress={() => router.replace(`/teacher/document/${uploadedId}`)}
            style={{ width: "100%" }}
          />
        </ProCard>
      ) : (
        <>
          <View style={{ gap: 8 }}>
            <ProButton
              label={t.mobileTeacher.cameraScan}
              icon={Camera}
              onPress={() => void scanFromCamera()}
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <ProButton
                label={t.mobileTeacher.pickPhotos}
                icon={ImagePlus}
                variant="secondary"
                onPress={() => void pickImages()}
                style={{ flex: 1 }}
              />
              <ProButton
                label={t.mobileTeacher.pickPdf}
                icon={FileUp}
                variant="secondary"
                onPress={() => void pickPdf()}
                style={{ flex: 1 }}
              />
            </View>
          </View>

          {pages.length > 0 && (
            <ProCard style={{ gap: 10 }}>
              <Text style={{ fontSize: 14, fontWeight: "800", color: colors.ink }}>
                {pages.length} {t.mobileTeacher.pagesSelected} ({kind.toUpperCase()})
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {pages.map((page, i) => (
                  <View key={page.id} style={st.thumbWrap}>
                    {kind === "images" ? (
                      <Image source={{ uri: page.uri }} style={st.thumb} />
                    ) : (
                      <View
                        style={[
                          st.thumb,
                          {
                            backgroundColor: colors["primary-soft"],
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 6,
                          },
                        ]}
                      >
                        <Text
                          style={{ fontSize: 11, fontWeight: "800", color: colors["primary-dark"], textAlign: "center" }}
                          numberOfLines={3}
                        >
                          {page.name}
                        </Text>
                      </View>
                    )}
                    <Pressable
                      onPress={() => setPages((cur) => cur.filter((p) => p.id !== page.id))}
                      accessibilityLabel={t.mobileTeacher.removePage}
                      style={[st.removeBtn, { backgroundColor: colors.danger }]}
                    >
                      <Trash2 size={12} color="#fff" />
                    </Pressable>
                    <Text style={{ fontSize: 11, color: colors.muted, textAlign: "center" }}>
                      {i + 1}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </ProCard>
          )}

          <ProCard style={{ gap: 12 }}>
            <FormField label={t.mobileTeacher.docTitleLabel} value={title} onChangeText={setTitle} />
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>
                {t.mobileTeacher.gradeLabel}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {GRADES.map((g) => {
                  const on = grade === g;
                  return (
                    <Pressable
                      key={g}
                      onPress={() => setGrade(g)}
                      style={[
                        st.chip,
                        {
                          backgroundColor: on ? colors.primary : surface.surface,
                          borderColor: on ? colors.primary : colors.line,
                        },
                      ]}
                    >
                      <Text
                        tabular
                        style={{
                          fontSize: 14,
                          fontWeight: "800",
                          color: on ? surface.onPrimary : colors.ink,
                        }}
                      >
                        {g}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            {units.length > 0 && (
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>
                  {t.mobileTeacher.unitOptional}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  <Pressable
                    onPress={() => setUnitId(null)}
                    style={[
                      st.unitChip,
                      {
                        backgroundColor: unitId === null ? colors["primary-soft"] : surface.surface,
                        borderColor: unitId === null ? colors.primary : colors.line,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "700", color: colors.ink }}>
                      {t.mobileTeacher.noUnit}
                    </Text>
                  </Pressable>
                  {units.map((u) => {
                    const on = unitId === u.id;
                    return (
                      <Pressable
                        key={u.id}
                        onPress={() => setUnitId(u.id)}
                        style={[
                          st.unitChip,
                          {
                            backgroundColor: on ? colors["primary-soft"] : surface.surface,
                            borderColor: on ? colors.primary : colors.line,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: "700",
                            color: on ? colors["primary-dark"] : colors.ink,
                          }}
                        >
                          U{u.number}: {u.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </ProCard>

          {statusText ? (
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.primary, textAlign: "center" }}>
              {statusText}
            </Text>
          ) : null}

          <ProButton
            label={busy ? t.mobileTeacher.uploading : t.mobileTeacher.uploadNow}
            loading={busy}
            disabled={pages.length === 0}
            onPress={() => void handleUpload()}
          />
        </>
      )}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  thumbWrap: { width: 78, gap: 4 },
  thumb: { width: 78, height: 102, borderRadius: 10 },
  removeBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  chip: {
    width: 38,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  unitChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
});
