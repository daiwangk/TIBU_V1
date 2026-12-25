import SquashToggle from './demos/SquashToggle';
import HoldConfirm from './demos/HoldConfirm';
import MagneticButton from './demos/MagneticButton';
import TabPill from './demos/TabPill';
import SkeletonHandoff from './demos/SkeletonHandoff';
import ProgressButton from './demos/ProgressButton';
import OriginMenu from './demos/OriginMenu';
import ExpandableSearch from './demos/ExpandableSearch';
import VelocityTilt from './demos/VelocityTilt';
import LiquidHeart from './demos/LiquidHeart';
import ConfirmPulse from './demos/ConfirmPulse';
import InlineExplanation from './demos/InlineExplanation';
import IconCrossfade from './demos/IconCrossfade';
import MaskReveal from './demos/MaskReveal';
import StagedFocus from './demos/StagedFocus';
import ThemeWipe from './demos/ThemeWipe';
import NumberOdometer from './demos/NumberOdometer';
import TextDecode from './demos/TextDecode';
import DragLift from './demos/DragLift';
import AvatarFan from './demos/AvatarFan';
import ToastStack from './demos/ToastStack';
import SwipeActions from './demos/SwipeActions';
import DrawCheckmark from './demos/DrawCheckmark';
import DepthCarousel from './demos/DepthCarousel';
import DeleteCollapse from './demos/DeleteCollapse';
import AsciiPreloader from './demos/AsciiPreloader';

const demos = [
  SquashToggle,
  HoldConfirm,
  MagneticButton,
  TabPill,
  SkeletonHandoff,
  ProgressButton,
  OriginMenu,
  ExpandableSearch,
  VelocityTilt,
  LiquidHeart,
  ConfirmPulse,
  InlineExplanation,
  IconCrossfade,
  MaskReveal,
  StagedFocus,
  ThemeWipe,
  NumberOdometer,
  TextDecode,
  DragLift,
  AvatarFan,
  ToastStack,
  SwipeActions,
  DrawCheckmark,
  DepthCarousel,
  DeleteCollapse,
  AsciiPreloader,
];

export default function DemoFrame({ id, ...props }) {
  const Demo = demos[id - 1];
  return <Demo {...props}/>;
}
