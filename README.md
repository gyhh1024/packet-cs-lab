# 数字逻辑与组成原理实验室

专注 **计算机组成原理（Computer Organization）** 的层次化原理图仿真实验平台，采用 **IEEE/ANSI 逻辑符号 + DIP 芯片封装 + 90° 正交布线 + 电气结节点 (`●`)**。

- **阶段 1 · 20 项层次化电路综合实验**：
  - 组合逻辑 · 基本门电路：`1-1 NOT` → `1-2 AND` → `1-3 OR` → `1-4 NOR` → `1-5 XOR` → `1-6 XNOR`
  - 组合逻辑 · 选择与译码：`1-7 MUX` → `1-8 DMUX` → `1-9 DEC2`
  - 算术逻辑单元（ALU）：`1-10 HA` → `1-11 FA` → `1-12 RCA2` → `1-13 RCA4 (256 组穷举验证)` → `1-14 ALU4`
  - 时序逻辑与单周期微架构：`1-15 BIT` → `1-16 REG2` → `1-17 INC2` → `1-18 PC2` → `1-19 IFU` → `1-20 CPU Core`
- **自由原理图工作台 (`Sandbox`)**：开放全部 20 类标准单元与时序器件，支持手动正交折点布线、缩放平移、ERC 浮空引脚检查与单步时钟激励 (`CLK ↑`)。
- **阶段 2 · 指令集架构与 Tiny-16 汇编实验**：`2-1 ADD`、`2-2 BLT` 累加循环、`2-3 MMIO` 显存写入、`2-4 VMAC4` 向量乘累加。

每个实验验证通过后，用户设计的电路将被综合封装为可复用子模块，并真实参与后续实验的递归网表仿真。

```powershell
npm install
npm run dev      # 本地预览
npm run build    # TypeScript + Vite 生产构建
npm run cap:sync # 同步至 android/ 工程

# 在装有 JDK 21 与 Android SDK 35 的本机打包 APK：
cd android
.\gradlew.bat assembleDebug

# 或推送至独立 GitHub 仓库，由 .github/workflows/build-apk.yml 云端自动产出 APK
```
