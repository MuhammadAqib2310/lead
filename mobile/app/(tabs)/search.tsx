import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, ActivityIndicator, RefreshControl,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { leadsApi, favoritesApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";
import Toast from "react-native-toast-message";

const INDUSTRIES = ["Technology","SaaS","Healthcare","Finance","Retail","Manufacturing","Education","Marketing","Consulting","Real Estate"];
const COUNTRIES = ["United States","United Kingdom","Canada","Australia","Germany","India","Singapore","Pakistan","UAE","Brazil"];

export default function SearchScreen() {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [industry, setIndustry] = useState("");
  const [country, setCountry] = useState("");
  const [page, setPage] = useState(1);
  const [activeQuery, setActiveQuery] = useState<any>(null);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["leads", activeQuery],
    queryFn: async () => {
      if (!activeQuery) return null;
      const r = await leadsApi.search({ ...activeQuery, page_size: 20 });
      return r.data;
    },
    enabled: !!activeQuery,
  });

  const search = (pg = 1) => {
    setPage(pg);
    setActiveQuery({ keyword, industry, country, page: pg });
    setShowFilters(false);
  };

  const addFav = async (id: number) => {
    try {
      await favoritesApi.add(id);
      Toast.show({ type: "success", text1: "Added to favorites" });
    } catch {
      Toast.show({ type: "error", text1: "Already in favorites" });
    }
  };

  const renderItem = ({ item }: any) => (
    <TouchableOpacity style={styles.card} onPress={() => router.push(`/company/${item.id}` as any)} activeOpacity={0.8}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name.charAt(0)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.companyName} numberOfLines={1}>{item.name}</Text>
          {item.industry && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.industry}</Text>
            </View>
          )}
        </View>
        <TouchableOpacity onPress={() => addFav(item.id)} style={styles.favBtn}>
          <Ionicons name="heart-outline" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
      <View style={styles.meta}>
        {item.country && <MetaItem icon="location-outline" text={item.country} />}
        {item.employee_range && <MetaItem icon="people-outline" text={item.employee_range} />}
        {item.revenue_range && <MetaItem icon="trending-up-outline" text={item.revenue_range} />}
      </View>
      {(item.ai_lead_score > 0) && (
        <View style={styles.scoreRow}>
          <View style={styles.scoreChip}>
            <Text style={styles.scoreLabel}>AI Score</Text>
            <Text style={styles.scoreValue}>{Math.round(item.ai_lead_score)}</Text>
          </View>
          <View style={[styles.scoreChip, { backgroundColor: colors.purpleBg }]}>
            <Text style={[styles.scoreLabel, { color: colors.purple }]}>Intent</Text>
            <Text style={[styles.scoreValue, { color: colors.purple }]}>{Math.round(item.buying_intent_score || 0)}</Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Lead Search</Text>
        <TouchableOpacity onPress={() => setShowFilters(!showFilters)} style={[styles.filterBtn, showFilters && styles.filterBtnActive]}>
          <Ionicons name="options-outline" size={18} color={showFilters ? colors.primary : colors.textSecondary} />
          <Text style={[styles.filterBtnText, showFilters && { color: colors.primary }]}>Filters</Text>
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.textMuted} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          value={keyword}
          onChangeText={setKeyword}
          onSubmitEditing={() => search()}
          placeholder="Company, industry, email..."
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
        />
        {keyword ? (
          <TouchableOpacity onPress={() => { setKeyword(""); setActiveQuery(null); }}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={() => search()} style={styles.searchBtn}>
          {isFetching ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.searchBtnText}>Go</Text>}
        </TouchableOpacity>
      </View>

      {/* Filters */}
      {showFilters && (
        <View style={styles.filtersBox}>
          <Text style={styles.filterSection}>Country</Text>
          <FlatList
            horizontal data={COUNTRIES} keyExtractor={(i) => i}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.lg }}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => setCountry(country === item ? "" : item)}
                style={[styles.chip, country === item && styles.chipActive]}>
                <Text style={[styles.chipText, country === item && styles.chipTextActive]}>{item}</Text>
              </TouchableOpacity>
            )}
          />
          <Text style={[styles.filterSection, { marginTop: 12 }]}>Industry</Text>
          <FlatList
            horizontal data={INDUSTRIES} keyExtractor={(i) => i}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.lg }}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => setIndustry(industry === item ? "" : item)}
                style={[styles.chip, industry === item && styles.chipActive]}>
                <Text style={[styles.chipText, industry === item && styles.chipTextActive]}>{item}</Text>
              </TouchableOpacity>
            )}
          />
          <TouchableOpacity style={styles.applyBtn} onPress={() => search()}>
            <Text style={styles.applyBtnText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Results */}
      {!activeQuery && !isLoading && (
        <View style={styles.empty}>
          <Ionicons name="search-outline" size={56} color={colors.textMuted} style={{ opacity: 0.3 }} />
          <Text style={styles.emptyTitle}>Search for leads</Text>
          <Text style={styles.emptyText}>Type a keyword or select filters above</Text>
        </View>
      )}

      {data && (
        <FlatList
          data={data.results}
          keyExtractor={(i) => String(i.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: spacing.lg, gap: 10, paddingBottom: 100 }}
          ListHeaderComponent={
            <Text style={styles.resultsCount}>
              {data.total.toLocaleString()} results
            </Text>
          }
          ListFooterComponent={
            data.total_pages > 1 ? (
              <View style={styles.pagination}>
                <TouchableOpacity onPress={() => search(page - 1)} disabled={page <= 1} style={[styles.pageBtn, page <= 1 && { opacity: 0.3 }]}>
                  <Ionicons name="chevron-back" size={16} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.pageText}>{page} / {data.total_pages}</Text>
                <TouchableOpacity onPress={() => search(page + 1)} disabled={page >= data.total_pages} style={[styles.pageBtn, page >= data.total_pages && { opacity: 0.3 }]}>
                  <Ionicons name="chevron-forward" size={16} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
            ) : null
          }
        />
      )}
      {isLoading && <ActivityIndicator color={colors.primary} style={{ flex: 1 }} />}
    </View>
  );
}

function MetaItem({ icon, text }: { icon: any; text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <Ionicons name={icon} size={12} color={colors.textMuted} />
      <Text style={{ fontSize: 12, color: colors.textMuted }}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  title: { ...typography.h2 },
  filterBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border },
  filterBtnActive: { borderColor: colors.primary, backgroundColor: colors.infoBg },
  filterBtnText: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },
  searchBar: { flexDirection: "row", alignItems: "center", marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  searchInput: { flex: 1, height: 46, color: colors.textPrimary, fontSize: 15 },
  searchBtn: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 6, marginLeft: 8 },
  searchBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  filtersBox: { backgroundColor: colors.bgCard, paddingVertical: spacing.md, borderBottomWidth: 1, borderColor: colors.border },
  filterSection: { fontSize: 11, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.8, paddingHorizontal: spacing.lg, marginBottom: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.bgInput, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.infoBg, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: "700" },
  applyBtn: { margin: spacing.lg, marginTop: spacing.md, backgroundColor: colors.primary, borderRadius: radius.md, height: 44, alignItems: "center", justifyContent: "center" },
  applyBtnText: { color: "#fff", fontWeight: "700" },
  resultsCount: { fontSize: 13, color: colors.textMuted, marginBottom: spacing.sm },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 },
  avatar: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.primary + "33", alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.primary, fontWeight: "700", fontSize: 16 },
  companyName: { fontSize: 15, fontWeight: "600", color: colors.textPrimary },
  badge: { backgroundColor: colors.infoBg, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2, alignSelf: "flex-start", marginTop: 3 },
  badgeText: { fontSize: 11, color: colors.primary, fontWeight: "600" },
  favBtn: { padding: 6 },
  meta: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  scoreRow: { flexDirection: "row", gap: 8, marginTop: 8 },
  scoreChip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.infoBg, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  scoreLabel: { fontSize: 11, color: colors.primary },
  scoreValue: { fontSize: 14, fontWeight: "700", color: colors.primary },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  emptyTitle: { fontSize: 18, fontWeight: "600", color: colors.textSecondary, marginTop: 12 },
  emptyText: { fontSize: 14, color: colors.textMuted, marginTop: 4, textAlign: "center" },
  pagination: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16, paddingVertical: spacing.lg },
  pageBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.bgCard, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  pageText: { fontSize: 14, color: colors.textSecondary, fontWeight: "600" },
});
