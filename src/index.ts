// vanji-ui: 管理画面向け UI コンポーネント（vanji + Tailwind CSS v4）
// 枠組み・ナビゲーション
export { AppShell, type AppShellProps, type AppShellSidebarContext } from './components/app-shell/app-shell';
export { Breadcrumb, type BreadcrumbItem, type BreadcrumbProps } from './components/breadcrumb/breadcrumb';
export { Grid, type GridProps } from './components/grid/grid';
export { PageHeader, type PageHeaderProps } from './components/page-header/page-header';
export { Pagination, pageRange, type PageEntry, type PaginationProps } from './components/pagination/pagination';
export { createRouter, type NavigateOptions, type NavigationType, type Params, type Route, type RouteContext, type Router, type RouterOptions, type RouterState } from './components/router/router';
export { RouterView, type RouterViewProps } from './components/router/router-view';
export { SidebarNav, type NavEntry, type NavGroup, type NavLink, type SidebarNavProps } from './components/sidebar-nav/sidebar-nav';
export { Stack, type StackAlign, type StackDirection, type StackJustify, type StackProps } from './components/stack/stack';
export { Stepper, stepStatus, type StepItem, type StepperProps, type StepStatus } from './components/stepper/stepper';
export { Tabs, type TabItem, type TabsProps } from './components/tabs/tabs';
// 表示
export { Alert, type AlertProps, type AlertVariant } from './components/alert/alert';
export { Avatar, AvatarGroup, type AvatarGroupProps, type AvatarProps, type AvatarShape, type AvatarSize } from './components/avatar/avatar';
export { Badge, type BadgeProps, type BadgeSize, type BadgeVariant } from './components/badge/badge';
export { Banner, type BannerProps, type BannerVariant } from './components/banner/banner';
export { Card, type CardProps } from './components/card/card';
export { DescriptionList, type DescriptionItem, type DescriptionListProps } from './components/description-list/description-list';
export { EmptyState, type EmptyStateProps } from './components/empty-state/empty-state';
export { Icon, type IconProps, type IconSize } from './components/icon/icon';
export { Kanban, type CardMove, type KanbanCardData, type KanbanColumn, type KanbanProps } from './components/kanban/kanban';
export { moveCard } from './components/kanban/board';
export { Progress, type ProgressProps, type ProgressVariant } from './components/progress/progress';
export { Skeleton, type SkeletonProps } from './components/skeleton/skeleton';
export { Spinner, type SpinnerProps, type SpinnerSize, type SpinnerVariant } from './components/spinner/spinner';
export { nextSort, nextSorts, sortRows, type SortDirection, type SortState } from './components/table/sort';
export { Table, type RowKey, type TableColumn, type TableColumnState, type TableProps } from './components/table/table';
export { Tag, TagGroup, type TagGroupProps, type TagProps, type TagSize } from './components/tag/tag';
export { Tree, type TreeNode, type TreeProps, type TreeSelection } from './components/tree/tree';
// 入力
export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from './components/button/button';
export { Checkbox, type CheckboxProps } from './components/checkbox/checkbox';
export { ColorInput, DEFAULT_PRESETS, type ColorInputProps } from './components/color-input/color-input';
export { Combobox, type ComboboxOption, type ComboboxProps } from './components/combobox/combobox';
export { Calendar, type CalendarProps, type CalendarSelection } from './components/date-input/calendar';
export { DateInput, type DateInputProps } from './components/date-input/date-input';
export { DualListbox, type DualListboxOption, type DualListboxProps } from './components/dual-listbox/dual-listbox';
export { Field, type FieldControl, type FieldProps } from './components/field/field';
export { FileInput, type FileEntry, type FileInputProps, type UploadContext, type UploadStatus } from './components/file-input/file-input';
export { Input, type InputProps } from './components/input/input';
export { RadioGroup, type RadioGroupProps, type RadioOption } from './components/radio-group/radio-group';
export { Select, type SelectOption, type SelectProps } from './components/select/select';
export { Switch, type SwitchProps } from './components/switch/switch';
export { Textarea, type TextareaProps } from './components/textarea/textarea';
// オーバーレイ
export { CommandPalette, matchesHotkey, rankCommands, type Command, type CommandPaletteProps } from './components/command-palette/command-palette';
export { Dialog, type DialogCloseReason, type DialogProps, type DialogSize } from './components/dialog/dialog';
export { Drawer, type DrawerPlacement, type DrawerProps } from './components/drawer/drawer';
export { DropdownMenu, type DropdownMenuProps, type MenuCloseReason, type MenuEntry, type MenuItem, type MenuSeparator } from './components/dropdown-menu/dropdown-menu';
export { Popover, type PopoverCloseReason, type PopoverProps } from './components/popover/popover';
export { toast, type ToastHandle, type ToastOptions, type ToastVariant } from './components/toast/toast';
export { Tooltip, type TooltipPlacement, type TooltipProps } from './components/tooltip/tooltip';
// 共通
export type { ControlProps, ControlSize } from './internal/control';
export { en, ja, setLocale, t, type MessageKey, type Messages } from './internal/i18n';
export type { Placement } from './internal/position';
export type { Content, MaybeReactive } from './internal/props';
export { matchText, normalizeText, type MatchMode } from './internal/text-match';
export { registerIcons, iconNames } from './icons/registry';
export type { IconDef } from './icons/types';
