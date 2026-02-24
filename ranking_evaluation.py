# =============================================================================
# TASK: Implement Offline Ranking Evaluation Metrics
#
# GOAL:
# Measure matchmaking quality using standard ranking metrics.
#
# ASSUMPTION:
# We do NOT have true deal outcome labels.
# So we use a proxy relevance definition:
#
# relevant = (Intent_Score >= 70)
#
# This allows evaluation of ranking quality.
#
# IMPLEMENT:
# - Precision@K
# - Recall@K
# - NDCG@K
# - MAP (Mean Average Precision)
# - ROC-AUC
# - Spearman correlation between score and Intent_Score
#
# =============================================================================

import numpy as np
import pandas as pd
from sklearn.metrics import roc_auc_score
from scipy.stats import spearmanr


# -----------------------------------------------------------------------------
# 1️⃣ Generate Relevance Label
# -----------------------------------------------------------------------------

def generate_relevance_label(df, threshold=70):
    """
    Create binary relevance label based on Intent_Score threshold.
    
    Args:
        df: DataFrame with Intent_Score column
        threshold: Intent_Score threshold for relevance (default 70)
    
    Returns:
        DataFrame with added 'relevant' column (1 if relevant, 0 otherwise)
    """
    df = df.copy()
    df["relevant"] = (df["Intent_Score"] >= threshold).astype(int)
    return df


# -----------------------------------------------------------------------------
# 2️⃣ Precision@K
# -----------------------------------------------------------------------------

def precision_at_k(df, k=10):
    """
    Compute Precision@K: fraction of top-K recommendations that are relevant.
    
    Args:
        df: DataFrame with Final_Score and relevant columns
        k: Number of top recommendations to consider
    
    Returns:
        Precision@K score (0.0 to 1.0)
    """
    df_sorted = df.sort_values("Final_Score", ascending=False).head(k)
    return df_sorted["relevant"].sum() / k


# -----------------------------------------------------------------------------
# 3️⃣ Recall@K
# -----------------------------------------------------------------------------

def recall_at_k(df, k=10):
    """
    Compute Recall@K: fraction of relevant items found in top-K recommendations.
    
    Args:
        df: DataFrame with Final_Score and relevant columns
        k: Number of top recommendations to consider
    
    Returns:
        Recall@K score (0.0 to 1.0)
    """
    df_sorted = df.sort_values("Final_Score", ascending=False).head(k)
    total_relevant = df["relevant"].sum()
    if total_relevant == 0:
        return 0
    return df_sorted["relevant"].sum() / total_relevant


# -----------------------------------------------------------------------------
# 4️⃣ NDCG@K
# -----------------------------------------------------------------------------

def dcg_at_k(scores):
    """
    Compute Discounted Cumulative Gain.
    
    Args:
        scores: Array of relevance scores (1 or 0)
    
    Returns:
        DCG value
    """
    scores = np.array(scores)
    return np.sum(
        (2**scores - 1) / np.log2(np.arange(2, len(scores) + 2))
    )

def ndcg_at_k(df, k=10):
    """
    Compute Normalized Discounted Cumulative Gain@K.
    Measures ranking quality with position discount.
    
    Args:
        df: DataFrame with Final_Score and relevant columns
        k: Number of top recommendations to consider
    
    Returns:
        NDCG@K score (0.0 to 1.0)
    """
    df_sorted = df.sort_values("Final_Score", ascending=False).head(k)
    actual = df_sorted["relevant"].values

    ideal = sorted(df["relevant"], reverse=True)[:k]

    dcg = dcg_at_k(actual)
    idcg = dcg_at_k(ideal)

    if idcg == 0:
        return 0

    return dcg / idcg


# -----------------------------------------------------------------------------
# 5️⃣ MAP (Mean Average Precision)
# -----------------------------------------------------------------------------

def mean_average_precision(df):
    """
    Compute Mean Average Precision across all relevant items.
    
    Args:
        df: DataFrame with Final_Score and relevant columns
    
    Returns:
        MAP score (0.0 to 1.0)
    """
    df_sorted = df.sort_values("Final_Score", ascending=False)
    relevant_count = 0
    precision_sum = 0

    for i, row in enumerate(df_sorted.itertuples(), start=1):
        if row.relevant == 1:
            relevant_count += 1
            precision_sum += relevant_count / i

    total_relevant = df["relevant"].sum()

    if total_relevant == 0:
        return 0

    return precision_sum / total_relevant


# -----------------------------------------------------------------------------
# 6️⃣ ROC-AUC
# -----------------------------------------------------------------------------

def compute_auc(df):
    """
    Compute ROC-AUC score.
    Measures how well Final_Score discriminates relevant from non-relevant items.
    
    Args:
        df: DataFrame with Final_Score and relevant columns
    
    Returns:
        ROC-AUC score (0.0 to 1.0, 0.5 is random)
    """
    if df["relevant"].nunique() < 2:
        print("Warning: Only one class present in labels, cannot compute AUC")
        return np.nan
    return roc_auc_score(df["relevant"], df["Final_Score"])


# -----------------------------------------------------------------------------
# 7️⃣ Spearman Correlation
# -----------------------------------------------------------------------------

def compute_spearman(df):
    """
    Compute Spearman rank correlation between Final_Score and Intent_Score.
    Measures if ranking aligns with intent signals.
    
    Args:
        df: DataFrame with Final_Score and Intent_Score columns
    
    Returns:
        Spearman correlation (-1.0 to 1.0)
    """
    corr, pvalue = spearmanr(df["Final_Score"], df["Intent_Score"])
    return corr, pvalue


# -----------------------------------------------------------------------------
# 8️⃣ Evaluate Everything
# -----------------------------------------------------------------------------

def evaluate_ranking(df, k=10, intent_threshold=35):
    """
    Compute all ranking evaluation metrics.
    
    Args:
        df: DataFrame with Final_Score and Intent_Score columns
        k: Number of top recommendations for P@K, R@K, NDCG@K
        intent_threshold: Intent_Score threshold for relevance label (default 35 for 0-50 scale)
    
    Returns:
        Dictionary with all metrics
    """
    # Generate relevance labels
    df = generate_relevance_label(df, threshold=intent_threshold)
    
    # Check if we have any relevant items
    num_relevant = df["relevant"].sum()
    total_items = len(df)
    
    print(f"\n📊 RANKING EVALUATION METRICS")
    print(f"{'='*60}")
    print(f"Dataset size: {total_items:,} buyers")
    print(f"Relevant items (Intent_Score >= {intent_threshold}): {num_relevant:,} ({num_relevant/total_items*100:.1f}%)")
    print(f"K value for ranking metrics: {k}")
    print(f"{'='*60}\n")
    
    # Compute all metrics
    results = {
        f"Precision@{k}": precision_at_k(df, k),
        f"Recall@{k}": recall_at_k(df, k),
        f"NDCG@{k}": ndcg_at_k(df, k),
        "MAP": mean_average_precision(df),
        "ROC-AUC": compute_auc(df)
    }
    
    # Add Spearman correlation
    spearman_corr, spearman_pval = compute_spearman(df)
    results["Spearman Correlation"] = spearman_corr
    results["Spearman p-value"] = spearman_pval
    
    return results


def print_ranking_results(results):
    """
    Pretty print ranking evaluation results.
    
    Args:
        results: Dictionary from evaluate_ranking()
    """
    print("🎯 RANKING QUALITY METRICS:")
    print("-" * 60)
    
    # Top-K metrics
    print("\n📍 Top-K Precision & Recall:")
    for key in results.keys():
        if "Precision@" in key or "Recall@" in key or "NDCG@" in key:
            value = results[key]
            print(f"  {key:20s}: {value:.4f} ({value*100:.2f}%)")
    
    # Overall metrics
    print("\n📊 Overall Ranking Quality:")
    print(f"  {'MAP':20s}: {results['MAP']:.4f} ({results['MAP']*100:.2f}%)")
    print(f"  {'ROC-AUC':20s}: {results['ROC-AUC']:.4f} ({results['ROC-AUC']*100:.2f}%)")
    
    # Correlation
    print("\n🔗 Correlation with Intent:")
    spearman = results['Spearman Correlation']
    spearman_pval = results['Spearman p-value']
    significance = "***" if spearman_pval < 0.001 else "**" if spearman_pval < 0.01 else "*" if spearman_pval < 0.05 else ""
    print(f"  {'Spearman ρ':20s}: {spearman:.4f} {significance} (p={spearman_pval:.4e})")
    
    print("\n" + "=" * 60)
    
    # Interpretation guide
    print("\n📖 INTERPRETATION GUIDE:")
    print("-" * 60)
    print("Precision@K: Higher is better (>0.5 = good, >0.7 = excellent)")
    print("NDCG@K:      Higher is better (>0.6 = good, >0.8 = excellent)")
    print("MAP:         Higher is better (>0.5 = good, >0.7 = excellent)")
    print("ROC-AUC:     >0.5 = better than random, >0.7 = good, >0.9 = excellent")
    print("Spearman ρ:  Closer to 1.0 = stronger alignment with intent")
    print("=" * 60)


# =============================================================================
# 9️⃣ Main Execution
# =============================================================================

if __name__ == "__main__":
    import sys
    
    print("\n" + "="*80)
    print("🎯 OFFLINE RANKING EVALUATION FOR MATCHMAKING ENGINE")
    print("="*80)
    
    # Load scored buyers
    try:
        df = pd.read_csv("buyers_scored.csv")
        print(f"\n✅ Loaded {len(df):,} scored buyers from buyers_scored.csv")
        
        # Check required columns
        required_cols = ["Final_Score", "Intent_Score"]
        missing_cols = [col for col in required_cols if col not in df.columns]
        if missing_cols:
            print(f"❌ Missing required columns: {missing_cols}")
            print(f"Available columns: {list(df.columns)}")
            sys.exit(1)
        
        print(f"✅ Required columns present: {required_cols}")
        
        # Display score statistics
        print(f"\n📊 Score Statistics:")
        print(f"  Final_Score:  mean={df['Final_Score'].mean():.4f}, std={df['Final_Score'].std():.4f}, range=[{df['Final_Score'].min():.4f}, {df['Final_Score'].max():.4f}]")
        print(f"  Intent_Score: mean={df['Intent_Score'].mean():.2f}, std={df['Intent_Score'].std():.2f}, range=[{df['Intent_Score'].min():.2f}, {df['Intent_Score'].max():.2f}]")
        
    except FileNotFoundError:
        print("\n❌ Error: buyers_scored.csv not found!")
        print("Please run scoring_engine.py first to generate scored data.")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error loading data: {e}")
        sys.exit(1)
    
    # Run evaluation for different K values
    print("\n" + "="*80)
    print("📊 EVALUATING RANKING QUALITY")
    print("="*80)
    
    k_values = [5, 10, 20, 50]
    
    # Use threshold=35 for 0-50 Intent_Score scale (70th percentile)
    intent_threshold = 35
    
    for k in k_values:
        print(f"\n{'='*80}")
        print(f"📍 K = {k}")
        print(f"{'='*80}")
        
        results = evaluate_ranking(df, k=k, intent_threshold=intent_threshold)
        print_ranking_results(results)
        
        # Save results
        results_df = pd.DataFrame([results])
        results_df.to_csv(f"ranking_metrics_k{k}.csv", index=False)
        print(f"\n💾 Results saved to ranking_metrics_k{k}.csv")
    
    # Generate comprehensive summary
    print("\n" + "="*80)
    print("📈 SUMMARY ACROSS ALL K VALUES")
    print("="*80)
    intent_threshold
    summary_data = []
    for k in k_values:
        results = evaluate_ranking(df, k=k, intent_threshold=70)
        results['K'] = k
        summary_data.append(results)
    
    summary_df = pd.DataFrame(summary_data)
    summary_df = summary_df[['K', f'Precision@{k_values[0]}', f'Recall@{k_values[0]}', 
                               f'NDCG@{k_values[0]}', 'MAP', 'ROC-AUC', 
                               'Spearman Correlation']].head(len(k_values))
    
    # Adjust column names dynamically
    summary_df.columns = ['K', 'Precision@K', 'Recall@K', 'NDCG@K', 'MAP', 'ROC-AUC', 'Spearman Correlation']
    
    print("\n" + summary_df.to_string(index=False))
    
    # Save comprehensive summary
    summary_df.to_csv("ranking_metrics_summary.csv", index=False)
    print(f"\n💾 Summary saved to ranking_metrics_summary.csv")
    
    print("\n" + "="*80)
    print("✅ RANKING EVALUATION COMPLETE!")
    print("="*80)
