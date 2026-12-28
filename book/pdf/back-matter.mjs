/*
 * Glossary and notation for the draft PDF. Glossary definitions are
 * passages from the chapter HTML. Notation explanations restate those
 * passages in a fuller register, without adding a claim the chapter
 * does not make. applyKeyTerms marks the first eligible use of each
 * glossary term.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);

export const GLOSSARY_TITLE = "Glossary";
export const NOTATION_TITLE = "Notation and formulas";

export const CHAPTERS = [
    {
        file: "book/chapter-1.html",
        title: "Chapter 1 – Describing data",
        terms: [
            { term: "mean", pattern: "\\bmean\\b", flags: "i", definition: "The mean is the average that adds the scores and divides by how many there are." },
            { term: "median", pattern: "\\bmedian\\b", flags: "i", definition: "The median is the middle value after the scores are lined up from smallest to largest. When one score sits in the middle, that score is the median. When two scores sit in the middle, the median is their average." },
            { term: "mode", pattern: "\\bmode\\b", flags: "i", definition: "The mode is the score that appears most often. When two scores share that highest count, both are modes (Illowsky and Dean, 2023)." },
            { term: "deviation", pattern: "\\bdeviations?\\b", flags: "i", definition: "A deviation is the score minus the mean." },
            { term: "moment", pattern: "\\bmoments?\\b", flags: "i", definition: "averages of powers of the values (or of their deviations) are called moments (Pishro-Nik, 2014)." },
            { term: "sample variance", pattern: "sample variance", flags: "i", definition: "The sample variance is a number for spread: the average of the squared deviations from the sample mean. Dividing by n − 1 instead of n corrects for using that mean." },
            { term: "sample standard deviation", pattern: "sample standard deviation", flags: "i", definition: "The sample standard deviation is a typical distance from the mean. It is the square root of the sample variance." },
            { term: "skew", pattern: "\\bskew\\b", flags: "i", definition: "a long tail on one side pulls the mean toward itself, so mean, median, and mode sit in different places (Illowsky and Dean, 2023). That imbalance is skew." },
            { term: "quartile", pattern: "\\bquartiles?\\b", flags: "i", definition: "The first quartile, Q₁, is the value with about a quarter of the scores at or below it." },
            { term: "five-number summary", pattern: "five-number summary", definition: "The five-number summary is the minimum, Q₁, the median, Q₃, and the maximum (Illowsky and Dean, 2023)." },
            { term: "interquartile range", pattern: "\\bIQR\\b", definition: "The interquartile range is the width of the middle half of the sorted scores: the third quartile minus the first." },
            { term: "fence", pattern: "\\bfences?\\b", flags: "i", definition: "The lower fence is a cutoff 1.5 times the interquartile range below the first quartile, and the upper fence is the same distance above the third quartile." },
            { term: "kernel density estimate", pattern: "kernel density estimate", flags: "i", definition: "A kernel density estimate sets a small kernel on each point and adds those kernels, so the same pile becomes a smooth curve." },
            { term: "quantile", pattern: "\\bquantiles?\\b", flags: "i", definition: "A quantile is the value that cuts off a stated share of a sorted list." },
            { term: "Q–Q plot", pattern: "Q–Q plots?", flags: "i", definition: "A Q–Q plot lines the sample’s quantiles up against a reference distribution, often the normal." },
        ],
        symbols: [
            ["$x_i$", "One score in the set being summarised."],
            ["$n$", "The number of scores in that set."],
            ["$\\sum$", "Adds the scores, or the terms written after it."],
            ["$\\bar{x}$", "The mean is the average that adds the scores and divides by how many there are."],
            ["$\\tilde{x}$", "The median. After the scores are lined up from smallest to largest, it is the middle score when the count is odd, and the average of the two middle scores when the count is even."],
            ["$x_{(i)}$", "The i-th score after the scores are lined up from smallest to largest. The first, $x_{(1)}$, is the smallest, and $x_{(n)}$ is the largest."],
            ["$s^2$", "The sample variance. Squared deviations from the sample mean are divided by n − 1 rather than by n, which corrects for using that mean."],
            ["$s$", "The sample standard deviation is a typical distance from the mean. It is the square root of the sample variance."],
            ["$\\sigma$", "The spread used to scale a deviation. Its square, σ², is the average squared deviation that scales the skew."],
            ["$Q_1$", "The first quartile. About a quarter of the sorted values sit at or below it."],
            ["$Q_3$", "The third quartile. About three quarters of the sorted values sit at or below it."],
            ["$\\mathrm{IQR}$", "The interquartile range is the width of the middle half of the sorted scores. It equals the third quartile minus the first, Q₃ − Q₁."],
            ["$h$", "The bandwidth: how wide each kernel is. A narrow kernel keeps the spikes in the density, and a wide one flattens them."],
            ["$K$", "The kernel placed on each point. Its shape — Gaussian, Epanechnikov, or boxcar — is how the weights fall away from that point."],
        ],
        formulas: [
            ["$$\\bar{x} = \\frac{\\sum x_i}{n}$$", "The mean. Add the scores and divide by how many there are. xᵢ is one score, n is the number of scores, and Σ adds them."],
            ["$$x_{(1)} \\le \\cdots \\le x_{(n)}$$", "The scores lined up from smallest to largest. The first in this order is the smallest score, and the last is the largest. The median is read from this order."],
            ["$$\\tilde{x} = x_{((n+1)/2)} \\text{ when } n \\text{ is odd}$$", "When the number of scores is odd, one score sits in the middle. The median is that score."],
            ["$$\\tilde{x} = \\frac{x_{(n/2)} + x_{(n/2+1)}}{2} \\text{ when } n \\text{ is even}$$", "When the number of scores is even, two scores sit in the middle. The median is their average."],
            ["$$m_2 = \\frac{\\sum (x_i - \\bar{x})^2}{n}$$", "The second moment is the average of the squared deviations from the mean, and so a number for spread. A deviation is the score minus the mean. The mean is the first moment. This average treats the sample mean as if it were already known."],
            ["$$s^2 = \\frac{\\sum (x_i - \\bar{x})^2}{n - 1}$$", "The sample variance. Dividing by n − 1 instead of n corrects for using the sample mean, which was taken from the same values. Dividing by n tends to produce an estimate that is a little too small."],
            ["$$s = \\sqrt{s^2}$$", "The sample standard deviation, the square root of the sample variance."],
            ["$$\\mathrm{skew} = \\frac{1}{n} \\sum \\left(\\frac{x_i - \\bar{x}}{\\sigma}\\right)^3$$", "The average cubed deviation, after each deviation has been scaled by the spread. The value is positive when the long tail is on the right. That tail pulls the mean toward itself, so the mean, the median, and the mode sit in different places."],
            ["$$\\mathrm{IQR} = Q_3 - Q_1$$", "The interquartile range, the width of the middle half. About a quarter of the sorted values sit at or below the first quartile, and about three quarters at or below the third."],
            ["$$\\hat{f}(x) = \\frac{1}{nh} \\sum K\\left(\\frac{x - x_i}{h}\\right)$$", "The smooth density at a place x on the axis: an average of a kernel placed on every point. A histogram’s bars move when the bin edges move; the kernel density follows the same pile without those cuts. xᵢ is one point, n is how many points there are, h is the bandwidth, K is the kernel, and Σ adds the kernels."],
            ["$$x = r^{s}$$", "The size after s proportional splits on Kapteyn’s board. r is the growth factor. Each right split multiplies the size by r, and s is how many right splits the grain took. Equal steps do not multiply, and that pile is symmetric."],
            ["$$\\ln x = s \\ln r$$", "The same proportional splits, added on a log axis. The pile of those logs is symmetric when the linear pile is skew."],
        ],
    },
    {
        file: "book/chapter-2.html",
        title: "Chapter 2 – Probability & sampling",
        terms: [
            { term: "parameter", pattern: "\\bparameters?\\b", flags: "i", definition: "A parameter is a fixed number that sets the process, such as its mean or a chance of success. It is not computed from the sample." },
            { term: "random variable", pattern: "random variables?", flags: "i", definition: "A random variable turns that outcome into a number." },
            { term: "distribution", pattern: "\\bdistributions?\\b", flags: "i", definition: "The distribution is the pattern of those numbers." },
            { term: "inference", pattern: "\\binference\\b", flags: "i", definition: "Inference uses the sample to say something about the parameter you cannot see (Illowsky and Dean, 2023)." },
            { term: "normal distribution", pattern: "normal distributions?", flags: "i", definition: "The normal distribution is one such curve, fixed by a center and a spread." },
            { term: "Bernoulli trial", pattern: "Bernoulli trials?", flags: "i", definition: "A coin toss is a Bernoulli trial: two outcomes, the same chance of heads every time, and no memory of the tosses before it." },
            { term: "binomial", pattern: "\\bbinomial\\b", flags: "i", definition: "Count the heads in n tosses and that count is binomial, the sum of those trials." },
            { term: "Poisson process", pattern: "Poisson process", flags: "i", definition: "A Poisson process fixes a stretch of time and counts arrivals that have no memory of one another." },
            { term: "standard error", pattern: "standard errors?", flags: "i", definition: "The spread of those means is the standard error, $\\sigma/\\sqrt{n}$, so a larger sample pulls them in tighter." },
            { term: "central limit theorem", pattern: "central limit theorem", flags: "i", definition: "As each sample gets larger, that distribution of means settles toward a normal curve, whatever shape the raw observations had (Grinstead and Snell, 1997). The central limit theorem is that statement about means." },
            { term: "chi-square", pattern: "chi-square", flags: "i", definition: "Square independent standard normal draws and add them up; the sum follows a chi-square distribution, the usual sampling model for a variance (Pearson, 1900)." },
            { term: "degrees of freedom", pattern: "degrees of freedom", flags: "i", definition: "The degrees of freedom are how many independent squared standard normals are added." },
            { term: "critical value", pattern: "critical values?", flags: "i", definition: "The critical value is the cutoff on the chi-square curve." },
            { term: "confidence interval", pattern: "confidence intervals?", flags: "i", definition: "A confidence interval is a range computed from a sample. In the target analogy the unknown value stays fixed and each interval is a shot, so the stated percentage describes the procedure over many samples — not the chance that this one interval covers that value (Neyman, 1937)." },
            { term: "goodness-of-fit", pattern: "goodness-of-fit", flags: "i", definition: "Pearson’s goodness-of-fit test compares observed counts with the counts a stated model expects." },
            { term: "test of independence", pattern: "test of independence", flags: "i", definition: "A test of independence builds those expected counts from the sample’s own row and column totals." },
        ],
        symbols: [
            ["$X$", "A random variable: it turns an outcome into a number. X is that number."],
            ["$\\Omega$", "The set of outcomes. The random variable maps an outcome in this set to a number."],
            ["$\\mathbb{R}$", "The real numbers, the values to which a random variable sends an outcome."],
            ["$\\mu$", "The center of a normal curve, and the population mean in the sampling formulas. As the mean of a random variable it is the expected value, the long-run average."],
            ["$\\sigma$", "The spread of a normal curve, and the population standard deviation when a standard error is formed from it. The variance of a random variable is the average squared deviation from its expected value."],
            ["$\\mathrm{E}[X]$", "The expected value of X, its long-run average."],
            ["$p$", "The chance of success on one trial."],
            ["$n$", "The number of trials in a binomial count, and the sample size when a mean is being studied."],
            ["$\\lambda$", "The Poisson mean. For arrivals, λ is the rate per unit of time, and λt is the mean count in a window of length t."],
            ["$\\bar{X}$", "The sample mean, the mean of the scores in one sample."],
            ["$\\mathrm{SE}$", "The standard error: how widely sample means spread. Written $\\sigma/\\sqrt{n}$, it pulls those means in more tightly as the sample grows."],
            ["$\\nu$", "How many squared standard normals are added. That number is the degrees of freedom of the chi-square. One square spikes at zero, and further squares move the curve to the right."],
            ["$\\alpha$", "The share of repeated intervals that miss a value held fixed. The coverage of the procedure over repeated samples is about 1 − α. The same α is a test’s significance level: the share of samples from a true reference that fall past the critical value."],
            ["$O_i$", "The observed count in category i."],
            ["$E_i$", "The expected count in category i, the count a stated model assigns to that category."],
            ["$\\mathrm{df}$", "Degrees of freedom. For a chi-square of counts they are one less than the number of categories. In a 2×2 table they are 3 when the chances are stated before the sample, and 1 when the expected counts are built from the sample’s own margins."],
            ["$k$", "A count of successes, or the number of categories, according to the formula in which it appears."],
            ["$F(x)$", "The cumulative probability at x. X is the outcome as a number, and x is the place you read up to."],
        ],
        formulas: [
            ["$$X : \\Omega \\to \\mathbb{R}$$", "A random variable turns an outcome into a number. X is that number, Ω is the set of outcomes, and ℝ is the real numbers."],
            ["$$f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} \\exp\\left(-\\frac{(x - \\mu)^2}{2\\sigma^2}\\right)$$", "The height of the normal curve at a point x. The curve is fixed by a center μ and a spread σ. π is pi, and exp is the exponential. Once center and spread are in place, the area under the curve is held at 1."],
            ["$$F(x) = P(X \\le x)$$", "The cumulative probability at x. X is the outcome as a number, and x is the place you read up to. For a discrete outcome the curve is a staircase, and the jump equals the probability at that point."],
            ["$$P(a \\le X \\le b) = \\int_a^b f(x)\\, dx$$", "Probability as area under a density. f(x) is probability per unit length, so the height can exceed 1 while the area on an interval cannot. a and b are the ends of the interval. A single point has no width, so its probability is 0."],
            ["$$p(k) = \\binom{n}{k} p^{k} (1-p)^{n-k}$$", "The probability of k successes in n trials. n is how many trials, k is the count, p is the chance of one success, and C(n, k) is the number of ways to place those successes."],
            ["$$P(X = k) = \\binom{n}{k} p^k (1 - p)^{n - k}$$", "The chance of exactly k successes in n trials. Each trial has two outcomes, the same chance p of success, and no memory of the trials before it. C(n, k) is the number of ways to place those k successes among the n trials."],
            ["$$N(t) \\sim \\mathrm{Poisson}(\\lambda t)$$", "The number of arrivals in a window of length t. A Poisson process fixes that stretch of time and counts arrivals that have no memory of one another. λ is the rate, arrivals per unit of time."],
            ["$$P(N(t) = k) = \\frac{e^{-\\lambda t}(\\lambda t)^k}{k!}$$", "The chance of exactly k arrivals in the window. λt is the mean count, e is the exponential base, and k! is k factorial, the product 1 × 2 × … × k, with 0! = 1."],
            ["$$\\mathrm{SE} = \\frac{\\sigma}{\\sqrt{n}}$$", "The standard error: how widely sample means spread. σ is the population standard deviation and n is the sample size. A larger sample pulls the means in more tightly. With one real sample, that spread is estimated by $s/\\sqrt{n}$."],
            ["$$\\bar{X} \\approx N\\left(\\mu, \\frac{\\sigma^2}{n}\\right) \\text{ for large } n$$", "For a large sample, the distribution of the sample mean is about a normal curve, whatever shape the raw observations had. X̄ is that mean, μ and σ are the population mean and standard deviation, and N(mean, variance) names a normal curve. This is the central limit theorem’s statement about means."],
            ["$$\\chi^2_\\nu = Z_1^2 + \\cdots + Z_\\nu^2$$", "A chi-square value is a sum of squared standard normals. ν is how many squares are added, and each Z is one standard normal, drawn independently from a curve with mean 0 and variance 1. The sum is the usual sampling model for a variance."],
            ["$$\\mathrm{CI} = \\bar{X} \\pm z^* \\cdot \\frac{\\sigma}{\\sqrt{n}}$$", "An interval around the sample mean. X̄ is that mean, z* is the normal cutoff for the stated percentage, σ is the population standard deviation, and n is the sample size. The percentage describes the procedure over many samples, not the chance that this one interval covers a value held fixed."],
            ["$$\\chi^2 = \\sum \\frac{(O_i - E_i)^2}{E_i}$$", "Observed counts set against the counts a stated model expects, added over the categories. Oᵢ is the observed count and Eᵢ the expected count. The degrees of freedom are one less than the number of categories. A large value falls past the critical value, and the counts are then surprising if the model is true."],
            ["$$E = \\frac{\\text{row total} \\times \\text{column total}}{n}$$", "The expected count in a cell when the same chi-square is read as a test of independence. The expected counts are built from the sample’s own row and column totals, and n is the grand total. Nothing is estimated when the chances are known in advance, so a 2×2 table then has 3 degrees of freedom; estimating the two margins leaves 1."],
        ],
    },
    {
        file: "book/chapter-3.html",
        title: "Chapter 3 – Comparing means",
        terms: [
            { term: "z curve", pattern: "z curve", flags: "i", definition: "When a mean is compared against a known standard deviation, a z curve is the usual reference." },
            { term: "t distribution", pattern: "t distribution", flags: "i", definition: "Those tails are heavier still in a small sample; that wider curve is the t distribution, and it is the reference you will use for the two comparisons that follow (Student, 1908)." },
            { term: "independent-samples t-test", pattern: "independent-samples t-test", flags: "i", definition: "An independent-samples t-test asks whether the two group means differ by more than you would expect from the spread within the groups, using a t curve whose standard error combines those two spreads." },
            { term: "pooled variance", pattern: "pooled variance", flags: "i", definition: "The pooled variance is one spread for both groups, each group variance weighted by one less than its sample size." },
            { term: "paired design", pattern: "paired design", flags: "i", definition: "In a paired design, the two scores from each person become one difference." },
            { term: "power", pattern: "\\bpower\\b", flags: "i", definition: "Power is the chance of detecting an effect that is really there: the share of that alternative distribution that lands beyond the null cutoff (Oehlert, 2010)." },
            { term: "null", pattern: "\\bnull\\b", flags: "i", definition: "H₀, the null, is the claim that there is no effect. H₁, the alternative, is the claim that there is a real effect." },
            { term: "ANOVA", pattern: "\\bANOVA\\b", definition: "ANOVA asks the same kind of question when there may be more than two means: is the variation among group means large relative to the variation left inside groups?" },
            { term: "main effect", pattern: "main effects?", flags: "i", definition: "A main effect is one factor’s own contribution, apart from the interaction." },
            { term: "Type I error", pattern: "Type I errors?", definition: "The Type I error is the chance of declaring an effect when there is none." },
            { term: "interaction", pattern: "\\binteractions?\\b", flags: "i", definition: "the interaction is the pattern that appears only in the combination." },
            { term: "residual", pattern: "\\bresiduals?\\b", flags: "i", definition: "Those lines and planes leave a residual, the part the fit does not explain" },
        ],
        symbols: [
            ["$\\bar{X}$", "A sample mean. Where two groups are compared, X̄₁ and X̄₂ are the two group means."],
            ["$\\mu$", "The population mean, or the value a sample mean is compared with. For a paired comparison, μ₀ is the hypothesised mean change, here zero."],
            ["$\\sigma$", "The known standard deviation. A z comparison uses this population spread rather than an estimate from the sample."],
            ["$s$", "The sample standard deviation, the spread estimated from the same data. Using it, rather than a known σ, gives the reference curve heavier tails."],
            ["$n$", "The sample size. For two groups, n₁ and n₂ are the two sizes. For pairs, n is the number of pairs."],
            ["$\\mathrm{SE}$", "The standard error of the difference between two means. It combines the spreads within the groups."],
            ["$s_p^2$", "The pooled variance: the two group variances combined, each weighted by one less than its sample size."],
            ["$\\bar{d}$", "The mean of the person-by-person differences. Each difference is one person’s later score minus that person’s earlier score."],
            ["$H_0$", "The null is the claim that there is no effect. A significance cutoff is set on the sampling distribution that holds when the null is true."],
            ["$H_1$", "The alternative is the claim that there is a real effect. It shifts the sampling distribution of the test statistic away from the null."],
            ["$\\mathrm{MS}$", "A mean square: a sum of squares divided by its degrees of freedom."],
            ["$F$", "A ratio of mean squares. Variation among means is compared with variation left inside the groups, or with the error term that matches the effect."],
        ],
        formulas: [
            ["$$z = \\frac{\\bar{X} - \\mu}{\\frac{\\sigma}{\\sqrt{n}}}$$", "A sample mean compared with a known spread. X̄ is the sample mean, μ the population mean, σ the known standard deviation, and n the sample size. When the standard deviation is known, a z curve is the usual reference."],
            ["$$t = \\frac{\\bar{X} - \\mu}{\\frac{s}{\\sqrt{n}}}$$", "The same comparison when the spread is estimated from the sample, so the tails are heavier than those of z. s is the sample standard deviation. The tails are heavier still in a small sample, and that wider curve is the t distribution. For this one sample the degrees of freedom are n − 1."],
            ["$$t = \\frac{\\bar{X}_1 - \\bar{X}_2}{\\mathrm{SE}}$$", "How far two group means stand apart, in standard errors of their difference. The groups do not share people. The test asks whether the means differ by more than the spread within the groups would lead one to expect."],
            ["$$U_A = R_A - \\frac{n_A(n_A+1)}{2}$$", "The pairwise count for group A, written from the rank sum. R_A is that rank sum and n_A is how many scores are in A. U counts how often a score in one group precedes a score in the other."],
            ["$$\\hat{\\theta} = \\frac{U_B}{n_A n_B}$$", "U written as a rate: the share of pairs that group B wins. U_B is that count, and n_A and n_B are the two sample sizes. The rate estimates a probability. It is not a p-value."],
            ["$$E(U) = \\frac{n_A n_B}{2}$$", "The mean of U when every interleaving of the two samples is equally likely. n_A and n_B are the two sample sizes. Half the pairs is the rate one half."],
            ["$$\\mathrm{Var}(U) = \\frac{n_A n_B (n_A + n_B + 1)}{12}$$", "The variance of U when ties have probability 0. n_A and n_B are the two sample sizes. A tie changes this second moment, so the normal curve drawn from it is then not the exact reference."],
            ["$$s_p^2 = \\frac{(n_1 - 1)s_1^2 + (n_2 - 1)s_2^2}{n_1 + n_2 - 2}$$", "The pooled variance, the two group spreads combined. s₁² and s₂² are the group variances, and n₁ and n₂ are the sample sizes. The standard error of the difference is then the square root of this pooled variance times (1/n₁ + 1/n₂)."],
            ["$$t = \\frac{\\bar{d}}{\\frac{s_d}{\\sqrt{n}}},\\ \\text{with } \\mu_0 = 0$$", "The mean of the paired differences, set against a t curve, for a hypothesised change of zero. Each person contributes one difference, later score minus earlier score, which sets that person’s own level aside. d̄ is the mean difference, s_d its standard deviation, and n the number of pairs. The degrees of freedom are one less than the number of pairs."],
            ["$$\\mathrm{power} = P(\\text{reject } H_0 \\mid H_1 \\text{ true})$$", "The chance of detecting an effect that is really there: the share of the alternative distribution that lands beyond the cutoff set under the null. Power is not a fixed number. It rises with the size of the effect and with the sample size."],
            ["$$\\alpha = P(\\text{reject } H_0 \\mid H_0 \\text{ true})$$", "The chance of a false detection when there is no effect. α is that rate. The cutoff used for power is this significance cutoff, set under the null."],
            ["$$F = \\frac{\\mathrm{MS}_{\\mathrm{between}}}{\\mathrm{MS}_{\\mathrm{within}}}$$", "Variation among the group means, relative to the variation left inside the groups. Each mean square is a sum of squares divided by its degrees of freedom. With two groups the squared t equals this F, so the two procedures describe the same gap."],
            ["$$\\mathrm{SS}_{\\mathrm{total}} = \\mathrm{SS}_A + \\mathrm{SS}_B + \\mathrm{SS}_{AB} + \\mathrm{SS}_{\\mathrm{error}}$$", "The total sum of squares splits into factor A, factor B, their interaction, and error. Each factor has its own main effect, and the interaction is the pattern that appears only when the factors are combined. Each piece is tested by dividing its mean square by the error mean square."],
            ["$$Z = b_0 + b_1(\\text{Factor 1}) + e$$", "One line for separate groups, read as a single linear model. Z is the score, b₀ the intercept, b₁ the slope on the coded factor, and e the residual the line does not explain. Each person’s baseline stays in that residual, so the residual lines are long."],
        ],
    },
    {
        file: "book/chapter-4.html",
        title: "Chapter 4 – Association",
        terms: [
            { term: "covariance", pattern: "\\bcovariance\\b", flags: "i", definition: "Covariance is the average of the products of paired deviations from the two means, using the same n − 1 divisor as the sample variance. It keeps the units of both variables." },
            { term: "correlation", pattern: "\\bcorrelations?\\b", flags: "i", definition: "The correlation divides the covariance by the two standard deviations, so the shared movement lies on a scale from −1 to 1 (Pearson, 1896). A positive value means the variables rise together. A negative value means one falls as the other rises." },
            { term: "sum of squares", pattern: "sums? of squares", flags: "i", definition: "Sum of squares is simply another way to measure deviation — the same idea as variance, kept as a total rather than an average." },
            { term: "R²", pattern: "R²", definition: "That square is the same kind of share the linear model calls R²: the proportion of variance in one variable that a straight-line relationship with the other accounts for (Pearson, 1896)." },
        ],
        symbols: [
            ["$\\bar{x},\\ \\bar{y}$", "The means of the two variables measured together."],
            ["$s_x,\\ s_y$", "The standard deviations of those two variables. Dividing the covariance by them places the shared movement on a fixed scale."],
            ["$r$", "The correlation. It records shared movement on a scale from −1 to 1. The sign says whether the points rise together or one falls as the other rises."],
            ["$R^2$", "Squaring a correlation produces a share of variance: the proportion of variance in one variable that a straight-line relationship with the other accounts for."],
            ["$\\mathrm{Cov}$", "The covariance is the average of the products of paired deviations from the two means, kept in the units of both variables. A positive covariance widens the variance of a sum and narrows the variance of a difference."],
            ["$\\mathrm{SP}$", "The sum of products of the paired deviations. Sums of squares follow the same relation as variances, with this sum of products in the place of the covariance."],
        ],
        formulas: [
            ["$$\\mathrm{cov}(X, Y) = \\frac{\\sum (x_i - \\bar{x})(y_i - \\bar{y})}{n - 1}$$", "Shared movement, in the units of both variables. Each pair contributes the product of its two deviations from the means, and those products are averaged with the same n − 1 divisor used for a sample variance."],
            ["$$r = \\frac{\\mathrm{cov}(X, Y)}{s_x s_y}$$", "The covariance divided by the two standard deviations, so the shared movement lies on a scale from −1 to 1. s_x and s_y are those standard deviations."],
            ["$$R^2 = r^2$$", "Squaring the correlation turns its strength into a share of variance. That share is the same kind of share a linear model calls R²: the proportion of variance in one variable that a straight-line relationship with the other accounts for."],
            ["$$\\mathrm{Var}(X + Y) = \\mathrm{Var}(X) + \\mathrm{Var}(Y) + 2\\,\\mathrm{Cov}(X, Y)$$", "The variance of a sum. A positive covariance widens it. The variance of a difference changes the sign of that covariance term, so a positive covariance narrows the difference. Sums of squares obey the same relation, with a sum of products in place of the covariance."],
        ],
    },
    {
        file: "book/chapter-5.html",
        title: "Chapter 5 – Simple Linear Regression",
        terms: [
            { term: "ordinary least squares", pattern: "ordinary least squares", flags: "i", definition: "Ordinary least squares chooses the intercept and the slope that make the squared vertical gaps as small as they can be (Diez, Barr, and Çetinkaya-Rundel, 2012)." },
            { term: "intercept", pattern: "\\bintercepts?\\b", flags: "i", definition: "The intercept is the outcome the line gives when the predictor is 0." },
            { term: "error sum of squares", pattern: "error sum of squares", flags: "i", definition: "The error sum of squares is the smallest sum of squared vertical gaps between the outcomes and the line." },
        ],
        symbols: [
            ["$b_0$", "The intercept of a fitted line. For one predictor it is the intercept that accompanies the least-squares slope."],
            ["$b_1$", "The slope on a predictor: how the outcome changes with that predictor."],
            ["$\\mathrm{SST}$", "The total sum of squares. For an outcome it is the sum of squared deviations from the mean of that outcome."],
            ["$\\mathrm{SSR}$", "The regression sum of squares: the part of the total that a fitted line accounts for."],
            ["$\\mathrm{SSE}$", "The error sum of squares: the sum of squared vertical gaps that the line does not close. The least-squares fit makes this sum as small as it can be."],
        ],
        formulas: [
            ["$$\\hat{\\beta}_1 = \\frac{\\sum (x_i - \\bar{x})(y_i - \\bar{y})}{\\sum (x_i - \\bar{x})^2}$$", "The slope that makes the squared vertical gaps as small as they can be. xᵢ and yᵢ are one pair, and x̄ and ȳ are the two means. The intercept that goes with this slope is ȳ − β̂₁ x̄."],
            ["$$\\text{offspring deviate} \\approx \\tfrac{2}{3} \\times \\text{mid-parent deviate}$$", "Galton’s ratio for heights. The height-deviate of the offspring is, on the average, two-thirds of the height-deviate of the mid-parent, toward a level of mediocrity of 68¼ inches. A deviate is height minus that level. The teaching sample uses fathers and sons with a slope near that fraction."],
            ["$$\\mathrm{SST} = \\mathrm{SSR} + \\mathrm{SSE}$$", "The total sum of squares splits into the part the line accounts for and the part left over. SSR is the regression sum of squares and SSE is the error sum of squares, the minimum of the squared vertical gaps."],
            ["$$R^2 = \\frac{\\mathrm{SSR}}{\\mathrm{SST}}$$", "The share of the total that the line accounts for. It is the proportion of variance in the outcome that the straight line explains."],
        ],
    },
    {
        file: "book/chapter-6.html",
        title: "Chapter 6 – Multiple Regression",
        terms: [
            { term: "dummy code", pattern: "dummy codes?", flags: "i", definition: "Dummy codes are 0 or 1 labels for group membership." },
            { term: "analysis of covariance", pattern: "analysis of covariance", flags: "i", definition: "Coding one predictor as 0 or 1 turns the same equation into an analysis of covariance: one slope for each group, and b₃ is the difference between those slopes." },
            { term: "moderator", pattern: "\\bmoderators?\\b", flags: "i", definition: "A moderator changes the direction or the strength of the relation between a predictor and an outcome, so it answers when or for whom the relation holds (Baron and Kenny, 1986; Frazier, Tix, and Barron, 2004)." },
            { term: "simple slope", pattern: "simple slopes?", flags: "i", definition: "In the product model the simple slope of therapy on anxiety is b_X + b_XW · W: the slope at the current social support." },
        ],
        symbols: [
            ["$b_0$", "The intercept of a fitted plane. A second predictor has its own slope, b₂."],
            ["$b_1$", "The slope on a predictor: how the outcome changes with that predictor. A second predictor has its own slope, b₂."],
            ["$\\mathrm{SST}$", "The total sum of squares. For an outcome it is the sum of squared deviations from the mean of that outcome."],
            ["$\\mathrm{SSE}$", "The error sum of squares: the sum of squared vertical gaps that the plane does not close. The least-squares fit makes this sum as small as it can be."],
            ["$\\mathrm{SSM}$", "The model sum of squares for a plane: squared distances from the fitted values to the mean of the outcome, the part the plane accounts for."],
        ],
        formulas: [
            ["$$\\hat{Y} = b_0 + b_1 X_1 + b_2 X_2$$", "The fitted plane for two predictors. Ŷ is a fitted value, b₀ the intercept, and b₁ and b₂ the slopes on the predictors. The least-squares plane is the choice of intercept and slopes that makes the vertical gaps as small as they can be."],
            ["$$\\mathrm{SST} = \\mathrm{SSM} + \\mathrm{SSE}$$", "The same split, lifted from a line to a plane. SSM is the part the plane accounts for, the sum of squared distances from the fitted values to the mean of the outcome, and SSE is the sum of squared vertical gaps the plane does not close."],
            ["$$\\hat{Y} = b_0 + b_1 D_1 + b_2 D_2$$", "Dummy codes for three groups. D₁ and D₂ are 0 or 1, b₀ is the reference group’s mean, and each other coefficient is a difference from that mean. The fit is the same as a one-way ANOVA."],
            ["$$Y = b_0 + b_X X + b_W W + b_{XW} X W$$", "The moderated regression. Y is the outcome, X the predictor, W the moderator, and b_XW how much the slope of X changes with W."],
            ["$$b_X + b_{XW} W$$", "The simple slope of X at one value of W. b_X is the slope of X when W is 0, and b_XW is the interaction."],
            ["$$a \\cdot b = c - c^{\\prime}$$", "The indirect effect, equal to the total effect minus the direct effect. a is the path from X to the mediator, b the path from the mediator to Y after X, c the total effect, and c′ the direct effect."],
        ],
    },
    {
        file: "book/chapter-7.html",
        title: "Chapter 7 – Regression in Matrix & Summary Form",
        terms: [],
        symbols: [
            ["$X$", "The design matrix for a line with an intercept. One column is a 1 for every row, so the intercept has a column, and the next column is the predictor."],
            ["$\\beta$", "The coefficient vector: the intercept and the slope, or the intercept and one slope for each predictor. $\\hat{\\beta}$ is the vector that makes the squared vertical gaps as small as they can be."],
            ["$\\varepsilon$", "The column of residuals, the vertical gaps the line does not close. One entry is one row’s gap."],
        ],
        formulas: [
            ["$$y = X\\beta + \\varepsilon$$", "One equation per row, stacked. y is the column of outcomes, X the design matrix, β the intercept and the slopes, and ε the column of residuals. The normal equation $\\hat{\\beta} = (X^{\\mathrm{T}} X)^{-1} X^{\\mathrm{T}} y$ chooses the coefficient vector that makes the squared gaps as small as they can be."],
            ["$$\\hat{\\beta}_1 = \\frac{\\mathrm{Cov}(x, y)}{\\mathrm{Var}(x)} = \\frac{\\mathrm{SS}_{xy}}{\\mathrm{SS}_{xx}}$$", "The slope from the covariance of the predictor and the outcome, divided by the variance of the predictor. The sums of squares are those entries times n − 1, so the factor cancels and the slope is unchanged."],
            ["$$\\hat{\\beta}_1 = r\\frac{s_y}{s_x}$$", "The same slope from the summaries alone: the correlation times the spread of the outcome, divided by the spread of the predictor. The sample size does not move this slope. It changes the width of the band around the mean outcome."],
        ],
    },
    {
        file: "book/chapter-8.html",
        title: "Chapter 8 – Logistic Regression",
        terms: [
            { term: "odds", pattern: "(?<!log-)\\bodds\\b", flags: "i", definition: "Odds compare the chance of making the shot with the chance of missing it." },
            { term: "log-odds", pattern: "log-odds", definition: "The log-odds are the natural log of the odds." },
        ],
        symbols: [
            ["$p$", "The probability that a shot goes in. Odds are that probability divided by one minus it, and the fitted probability stays between 0 and 1."],
        ],
        formulas: [
            ["$$\\mathrm{odds} = \\frac{p}{1 - p}$$", "Odds compare the chance of the event with the chance it does not happen. p is the probability. Odds are never negative. The log of the odds can be negative or positive, so a straight line can fit it, and the probability read back from that line stays between 0 and 1."],
            ["$$p = \\frac{1}{1 + e^{-(\\beta_0 + \\beta_1 x)}}$$", "The fitted log-odds read back as a probability. β₀ + β₁ x is the straight line in the log-odds, e is the base of the natural log, and p stays between 0 and 1. One extra unit of x multiplies the odds by e to the power β₁."],
        ],
    },
    {
        file: "book/chapter-9.html",
        title: "Chapter 9 – Assumption tests",
        terms: [
            { term: "Kolmogorov–Smirnov test", pattern: "Kolmogorov–Smirnov tests?", flags: "i", definition: "The Kolmogorov–Smirnov test takes D as the largest vertical gap between a sample’s step curve and the curve it is compared with (Massey, 1951)." },
        ],
        symbols: [
            ["$W$", "The Shapiro–Wilk statistic. It compares the ordered scores with normal weights, and it tests normality only."],
            ["$D$", "The single largest vertical gap between a step curve and the curve it is compared with. The sign of each gap is dropped."],
            ["$F(x)$", "The height of the reference curve at x."],
            ["$F_A(x)$", "The height of sample A’s step curve at x. $F_B(x)$ is the height of sample B’s step curve at the same place."],
            ["$x_{(i)}$", "The i-th score after the scores are lined up from smallest to largest. The step curve jumps there from (i−1)/n, before the jump, to i/n, after it."],
        ],
        formulas: [
            ["$$W = \\frac{\\left(\\sum a_i x_{(i)}\\right)^2}{\\sum \\left(x_{(i)} - \\bar{x}\\right)^2}$$", "Shapiro–Wilk compares the ordered scores with normal weights. aᵢ is a normal weight, $x_{(i)}$ is an ordered score, x̄ is the sample mean, and the sum runs over the scores. A shift or a stretch multiplies the numerator and the denominator by the same factor, so the ratio tests shape. The statistic tests normality only."],
            ["$$D = \\max_i \\left\\{ \\left| F(x_{(i)}) - \\frac{i-1}{n} \\right|, \\left| \\frac{i}{n} - F(x_{(i)}) \\right| \\right\\}$$", "D is the single largest absolute gap at the ordered scores. The first term is the gap before the jump, the sample height (i−1)/n against F at that score. The second is the gap after the jump, i/n against the same height. The sign of each gap is dropped. F(x) is the reference curve’s height at x, $x_{(i)}$ is the i-th ordered score, and n is how many scores are in the sample."],
            ["$$D = \\max_x \\left| F_A(x) - F_B(x) \\right|$$", "D is the largest vertical gap between the two step curves. At each score the gap is measured just before a jump and just after it, and D is the largest of those gaps across every row. $F_A(x)$ and $F_B(x)$ are the heights of the two sample curves at x. When the samples share a score, the two measurements are the gap before both jumps and the gap after both jumps."],
            ["$$E_j = n\\left[\\Phi(z_j) - \\Phi(z_{j-1})\\right]$$", "The count a bin expects under the normal curve. n is the sample size, zⱼ is the standardized edge of bin j, and Φ is the normal curve’s cumulative probability. The degrees of freedom are k − 3 when the mean and the spread are estimated from the sample, and k − 1 against a fixed normal."],
            ["$$W = \\frac{N-k}{k-1}\\frac{\\sum_i n_i(\\bar{Z}_{i\\cdot}-\\bar{Z}_{\\cdot\\cdot})^2}{\\sum_i\\sum_j (Z_{ij}-\\bar{Z}_{i\\cdot})^2}$$", "Levene’s test is the ANOVA F on the distances from a group center. Z is one score’s distance from its group’s center, n_i is the size of group i, k is how many groups, and N is how many scores. A large value means the distances differ by group."],
        ],
    },
    {
        file: "book/chapter-10.html",
        title: "Chapter 10 – Psychophysics",
        terms: [
            { term: "method of constant stimuli", pattern: "method of constant stimuli", flags: "i", definition: "Fechner’s method of constant stimuli, which he called the method of right and wrong cases, repeats one comparison of a standard weight and a comparison weight, and each trial ends in that binary call (Fechner, 1860; Dzhafarov and Colonius, 2011)." },
            { term: "precision", pattern: "\\bprecision\\b", flags: "i", definition: "Fechner’s precision h is a Gauss measure of that same noise: a larger h is a quieter sense, and h is tied to σ by a √2 scale that leaves every formula otherwise the same." },
        ],
        symbols: [
            ["$D$", "The physical weight difference between the comparison weight and the standard."],
            ["$c$", "The order or hand bias, in grams. One comparison order adds c, and the other subtracts it."],
            ["$\\sigma$", "The spread of the trial-to-trial noise in the perceived difference."],
            ["$h$", "Fechner’s precision. A larger h is a quieter sense. It is tied to σ by a √2 scale."],
            ["$p$", "The proportion correct: the chance the perceived difference falls above 0 g."],
            ["$t$", "Fechner’s transformed score, a straight line in the weight difference."],
            ["$Y^*$", "The perceived difference on one trial: D + c plus a normal noise."],
        ],
        formulas: [
            ["$$Y^* = D + c + \\Delta,\\quad \\Delta \\sim N(0, \\sigma^2)$$", "The perceived difference on one trial. Y* is that perceived difference, D the physical weight difference, c the order or hand bias, and Δ a normal noise with spread σ."],
            ["$$p = P(Y^* > 0) = \\Phi\\left(\\frac{D + c}{\\sigma}\\right)$$", "The proportion correct: the chance the perceived difference falls above 0 g. p is that proportion, and Φ is the standard normal cumulative distribution."],
            ["$$t = h(D + c)$$", "The transformed score, a straight line in the weight difference. t is Fechner’s measure of perceived difference across trials, and h is the precision."],
        ],
    },
    {
        file: "book/chapter-11.html",
        title: "Chapter 11 – Cognitive models",
        terms: [
            { term: "probit", pattern: "\\bprobits?\\b", flags: "i", definition: "A probit is the inverse of the standard normal cumulative distribution." },
            { term: "criterion", pattern: "\\bcriteri(?:a|on)\\b", flags: "i", definition: "The criterion is the cutoff on the evidence axis." },
        ],
        symbols: [
            ["$d^{\\prime}$", "The distance between the noise mean and the signal mean, when the two evidence curves are normal and share a spread."],
            ["$c$", "The cutoff, measured from the point halfway between the two means. A negative value sits toward yes."],
            ["$Z$", "The z score of a rate. Z(HR) is the z score of the hit rate, and Z(FAR) is the z score of the false-alarm rate."],
            ["$\\beta$", "The likelihood ratio at the cutoff: the height of the signal curve divided by the height of the noise curve. For equal-variance curves it equals exp(d′ c)."],
            ["$\\Phi$", "The standard normal cumulative distribution. Its inverse is the probit, which turns a probability into an unbounded score."],
            ["$\\beta_0$", "The intercept of the probit line. Under centered coding it is −c. Under dummy coding it is the z score of the false-alarm rate."],
            ["$\\beta_1$", "The slope of the probit line. When the noise code and the signal code are one unit apart, the slope is d′."],
        ],
        formulas: [
            ["$$d^{\\prime} = Z(\\mathrm{HR}) - Z(\\mathrm{FAR})$$", "How far apart the signal curve and the noise curve are. HR is the hit rate and FAR the false-alarm rate. The two curves are normal and share a spread. A rate of 0 or 1 makes the z score infinite, so the log-linear rule adds 0.5 to every cell before the z scores are taken."],
            ["$$c = -\\frac{1}{2}\\left[Z(\\mathrm{HR}) + Z(\\mathrm{FAR})\\right]$$", "The cutoff, measured from the point halfway between the two means. A negative c is a cutoff set toward yes. A positive c is a cutoff set toward no."],
            ["$$\\beta = \\exp(d^{\\prime} c)$$", "The likelihood ratio at the cutoff for equal-variance curves. It is the height of the signal curve at the cutoff, divided by the height of the noise curve."],
            ["$$A_{d^{\\prime}} = \\Phi\\left(\\frac{d^{\\prime}}{\\sqrt{2}}\\right)$$", "The area under the equal-variance curve of hit rate against false-alarm rate. It is the proportion correct when signal and noise are shown together. The yes/no cutoff does not enter."],
            ["$$\\Phi^{-1}\\!\\left(P(\\mathrm{Yes}\\mid X)\\right) = \\beta_0 + \\beta_1 X$$", "The probit of saying yes, as a straight line in the stimulus code. X is that code. When the codes are one unit apart the slope is d′, and the intercept depends on the coding."],
            ["$$P(y = 1 \\mid x) = \\Phi(\\beta_0 + \\beta_1 x)$$", "The probability of a pass. y is 1 for a pass and 0 for a fail, x is the predictor, and Φ is the standard normal cumulative distribution. The fitted chance stays between 0 and 1."],
            ["$$L_i = p_i^{y_i}(1 - p_i)^{1 - y_i}$$", "One row’s contribution to the likelihood. A pass uses the predicted probability. A fail uses one minus that probability. The likelihood of the table is the product of the rows."],
        ],
    },
];

function glossSentence(definition) {
    return /[.!?]$/.test(definition) ? definition : `${definition}.`;
}

function esc(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function decode(value) {
    return String(value || "")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/\s+/g, " ")
        .trim();
}

function push(blocks, block) {
    blocks.push({ keep: false, breakBefore: false, backMatter: true, ...block });
}

export function backMatterBlocks() {
    const blocks = [];
    push(blocks, {
        kind: "h1",
        dest: "dest-glossary",
        navKind: "back",
        navTitle: GLOSSARY_TITLE,
        runningTitle: GLOSSARY_TITLE,
        keep: true,
        breakBefore: true,
        html: `<h1 class="back-title" id="dest-glossary">${GLOSSARY_TITLE}</h1>`,
    });
    push(blocks, {
        kind: "p",
        html: "<p>Selected terms, grouped under the chapter that introduces them, in that chapter’s wording.</p>",
    });
    for (const chapter of CHAPTERS) {
        if (!chapter.terms.length) continue;
        push(blocks, {
            kind: "h2",
            keep: true,
            html: `<h2 class="back-chapter">${esc(chapter.title)}</h2>`,
        });
        for (const entry of chapter.terms) {
            push(blocks, {
                kind: "gloss",
                html: `<p class="gloss-item"><span class="gloss-term">${esc(entry.term)}.</span> ${esc(glossSentence(entry.definition))}</p>`,
            });
        }
    }
    push(blocks, {
        kind: "h1",
        dest: "dest-notation",
        navKind: "back",
        navTitle: NOTATION_TITLE,
        runningTitle: NOTATION_TITLE,
        keep: true,
        breakBefore: true,
        html: `<h1 class="back-title" id="dest-notation">${NOTATION_TITLE}</h1>`,
    });
    push(blocks, {
        kind: "p",
        html: "<p>The symbols of each chapter, followed by the formulas that chapter turns on.</p>",
    });
    for (const chapter of CHAPTERS) {
        push(blocks, {
            kind: "h2",
            keep: true,
            html: `<h2 class="back-chapter">${esc(chapter.title)}</h2>`,
        });
        push(blocks, { kind: "label", keep: true, html: `<p class="book-label">Symbols</p>` });
        for (const [symbol, meaning] of chapter.symbols) {
            push(blocks, {
                kind: "symbol",
                html: `<p class="symbol-item"><span class="symbol">${symbol}</span><span class="symbol-meaning">${esc(meaning)}</span></p>`,
            });
        }
        push(blocks, { kind: "label", keep: true, html: `<p class="book-label">Formulas</p>` });
        for (const [formula, gloss] of chapter.formulas) {
            push(blocks, {
                kind: "formula-note",
                html: `<div class="formula-note"><span class="formula-text">${formula}</span><span class="formula-gloss">${esc(gloss)}</span></div>`,
            });
        }
    }
    return blocks;
}

function classesOf(raw) {
    const match = /class="([^"]*)"/.exec(raw || "");
    return new Set(match ? match[1].split(/\s+/).filter(Boolean) : []);
}

function badOpen(tag, classes, stack) {
    if (["h1", "h2", "h3", "h4", "script", "button", "svg", "style"].includes(tag)) return true;
    if (
        classes.has("book-label")
        || classes.has("book-subhead")
        || classes.has("connection-formulae")
        || classes.has("connection-formula-line")
        || classes.has("connection-gloss-line")
        || classes.has("connection-symbols-line")
        || classes.has("book-still-name")
        || classes.has("book-still-title")
        || classes.has("book-pane-title")
        || classes.has("book-ref-list")
        ||         classes.has("book-still")
        || classes.has("book-subfig")
        || classes.has("book-goals")
    ) return true;
    return stack.some((item) => item.bad);
}

/* Text that may carry a first-use italic, and text already wrapped.
   Headings, the chapter learning-goals block, labels, formula boxes,
   captions, and references are neither. A learning-goals preview is
   not the sentence that defines the term. */
function scanRanges(html) {
    const ranges = [];
    const stack = [];
    const re = /<!--[\s\S]*?-->|<\/([A-Za-z][\w:-]*)\s*>|<([A-Za-z][\w:-]*)\b([^>]*?)(\/?)>|([^<]+)/g;
    let match;
    let inArticle = false;
    while ((match = re.exec(html))) {
        if (match[0].startsWith("<!--")) continue;
        if (match[1]) {
            const name = match[1].toLowerCase();
            while (stack.length && stack[stack.length - 1].tag !== name) stack.pop();
            const closed = stack.pop();
            if (closed && closed.article) inArticle = false;
            continue;
        }
        if (match[2]) {
            const tag = match[2].toLowerCase();
            const classes = classesOf(match[3]);
            const self = match[4] === "/" || VOID.has(tag);
            const article = tag === "article" && classes.has("book-doc");
            const key = tag === "em" && classes.has("key-term");
            const item = {
                tag,
                bad: badOpen(tag, classes, stack),
                article,
                key,
            };
            if (article) inArticle = true;
            if (!self) stack.push(item);
            continue;
        }
        if (!match[5] || !inArticle || !match[5].trim()) continue;
        const key = stack.some((item) => item.key);
        const bad = stack.some((item) => item.bad);
        if (bad && !key) continue;
        ranges.push({
            start: match.index,
            end: match.index + match[5].length,
            kind: key ? "wrapped" : "open",
        });
    }
    return ranges;
}

function firstMatch(html, ranges, consumed, term) {
    const re = new RegExp(term.pattern, term.flags || "");
    for (const range of ranges) {
        const cuts = consumed
            .filter((span) => span[0] < range.end && span[1] > range.start)
            .map((span) => [Math.max(span[0], range.start), Math.min(span[1], range.end)])
            .sort((a, b) => a[0] - b[0]);
        const free = [];
        let cursor = range.start;
        for (const [start, end] of cuts) {
            if (start > cursor) free.push([cursor, start]);
            cursor = Math.max(cursor, end);
        }
        if (cursor < range.end) free.push([cursor, range.end]);
        for (const [start, end] of free) {
            const found = re.exec(html.slice(start, end));
            if (!found) continue;
            const at = start + found.index;
            return { start: at, end: at + found[0].length, kind: range.kind, text: found[0] };
        }
    }
    return null;
}

export function applyKeyTerms(html, terms) {
    const ranges = scanRanges(html);
    const consumed = [];
    const inserts = [];
    const ordered = [...terms].sort((a, b) => b.pattern.length - a.pattern.length);
    for (const term of ordered) {
        const found = firstMatch(html, ranges, consumed, term);
        if (!found) throw new Error(`No first use in the chapter text for “${term.term}”`);
        consumed.push([found.start, found.end]);
        if (found.kind === "open") inserts.push(found);
    }
    inserts.sort((a, b) => b.start - a.start);
    let out = html;
    for (const hit of inserts) {
        out = `${out.slice(0, hit.start)}<em class="key-term">${out.slice(hit.start, hit.end)}</em>${out.slice(hit.end)}`;
    }
    return out;
}

export function previewKeyTerms(html, terms) {
    const marked = applyKeyTerms(html, terms);
    const ranges = scanRanges(marked);
    const consumed = [];
    const ordered = [...terms].sort((a, b) => b.pattern.length - a.pattern.length);
    const rows = [];
    for (const term of ordered) {
        const found = firstMatch(marked, ranges, consumed, term);
        if (!found) throw new Error(`No first use in the chapter text for “${term.term}”`);
        consumed.push([found.start, found.end]);
        const around = marked.slice(Math.max(0, found.start - 45), found.end + 45).replace(/\s+/g, " ");
        rows.push({ term: term.term, kind: found.kind, text: found.text, around });
    }
    return rows;
}

function chapterPlain(root, file) {
    const html = readFileSync(path.join(root, file), "utf8");
    return { html, plain: decode(html) };
}

/* Glossary definitions remain passages of the chapter. The formulas
   themselves must still be the chapter’s formulas. Their explanations
   are longer restatements, so they are checked for length rather than
   for a verbatim copy. First-use italics must already match
   applyKeyTerms. */
export function assertBackMatter(root) {
    const seen = new Set();
    for (const chapter of CHAPTERS) {
        const { html, plain } = chapterPlain(root, chapter.file);
        if (applyKeyTerms(html, chapter.terms) !== html) {
            throw new Error(`First-use italics are missing or out of place in ${chapter.file}`);
        }
        const wrapped = [...html.matchAll(/<em class="key-term">([^<]*)<\/em>/g)].map((match) => match[1]);
        if (wrapped.length !== chapter.terms.length) {
            throw new Error(`${chapter.file}: ${wrapped.length} first-use italics, ${chapter.terms.length} glossary terms`);
        }
        if (/<h[1-3][^>]*>[^<]*<em class="key-term">/.test(html)) {
            throw new Error(`${chapter.file}: a key term is italicised in a heading`);
        }
        for (const goal of html.matchAll(/<([a-z0-9]+)\b[^>]*\bclass="[^"]*\bbook-goals\b[^"]*"[^>]*>[\s\S]*?<\/\1>/gi)) {
            if (goal[0].includes("key-term")) {
                throw new Error(`${chapter.file}: a key term is italicised in the learning goals`);
            }
        }
        for (const entry of chapter.terms) {
            if (!plain.includes(entry.definition)) {
                throw new Error(`${chapter.file}: definition is not in the chapter text: ${entry.definition}`);
            }
            if (seen.has(entry.term)) throw new Error(`Duplicate glossary term ${entry.term}`);
            seen.add(entry.term);
        }
        for (const [symbol, meaning] of chapter.symbols) {
            const text = decode(meaning);
            if (!symbol.trim()) throw new Error(`${chapter.file}: empty symbol`);
            if (text.length < 24 || !text.endsWith(".")) {
                throw new Error(`${chapter.file}: symbol explanation is still a fragment: ${meaning}`);
            }
        }
        for (const [formula, gloss] of chapter.formulas) {
            const formulaText = decode(formula);
            if (!plain.includes(formulaText)) {
                throw new Error(`${chapter.file}: formula is not in the chapter text: ${formulaText}`);
            }
            const text = decode(gloss);
            if (text.length < 40 || !text.endsWith(".")) {
                throw new Error(`${chapter.file}: formula explanation is still a fragment: ${gloss}`);
            }
        }
    }
    const intro = readFileSync(path.join(root, "book/index.html"), "utf8");
    if (intro.includes("key-term") || intro.includes("dest-glossary") || intro.includes("dest-notation")) {
        throw new Error("The introduction carries glossary markup");
    }
}
