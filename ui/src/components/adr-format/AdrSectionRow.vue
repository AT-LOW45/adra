<template>
	<Reorder.Item
		as="li"
		:value="section"
		class="relative grid grid-cols-1 md:grid-cols-[2rem_minmax(0,14rem)_minmax(0,1fr)_6rem_7rem] gap-3 items-start rounded-lg border border-slate-200 p-3 bg-white"
		:while-drag="{ boxShadow: '0 10px 25px rgba(15, 23, 42, 0.12)' }"
	>
		<span
			class="hidden md:flex items-center justify-end gap-1 text-slate-400 font-mono text-sm pt-2.5 touch-none"
			:class="total > 1 ? 'cursor-grab active:cursor-grabbing' : ''"
		>
			<i v-if="total > 1" class="pi pi-bars text-xs" />
			{{ index + 1 }}
		</span>

		<!-- The whole row is draggable, so every control stops pointerdown from
		     reaching it. Without this a drag would start on mousedown in a text
		     field and selecting a word would be impossible. -->
		<div class="flex flex-col gap-1" @pointerdown.stop>
			<label :for="`section-title-${section.key}`" class="md:sr-only text-sm text-slate-600">Section title</label>
			<InputText
				:id="`section-title-${section.key}`"
				v-model="section.title"
				placeholder="e.g. Decision"
				maxlength="100"
				:invalid="!!error"
				fluid
			/>
			<small v-if="error" class="text-red-600">{{ error }}</small>
		</div>

		<div class="flex flex-col gap-1" @pointerdown.stop>
			<label :for="`section-purpose-${section.key}`" class="md:sr-only text-sm text-slate-600">What it's for</label>
			<Textarea
				:id="`section-purpose-${section.key}`"
				v-model="section.purpose"
				placeholder="Optional. Without it, the review judges the section by its title."
				maxlength="500"
				rows="1"
				auto-resize
				fluid
			/>
		</div>

		<div class="flex items-center gap-2 md:pt-2" @pointerdown.stop>
			<ToggleSwitch v-model="section.required" :input-id="`section-required-${section.key}`" />
			<label :for="`section-required-${section.key}`" class="md:sr-only text-sm text-slate-600">Required</label>
		</div>

		<div class="flex items-center gap-1 md:justify-end" @pointerdown.stop>
			<Button
				icon="pi pi-arrow-up"
				severity="secondary"
				text
				rounded
				size="small"
				:disabled="index === 0"
				:aria-label="`Move ${section.title || 'section'} up`"
				@click="emit('move', -1)"
			/>
			<Button
				icon="pi pi-arrow-down"
				severity="secondary"
				text
				rounded
				size="small"
				:disabled="index === total - 1"
				:aria-label="`Move ${section.title || 'section'} down`"
				@click="emit('move', 1)"
			/>
			<Button
				icon="pi pi-trash"
				severity="danger"
				text
				rounded
				size="small"
				:disabled="total === 1"
				:aria-label="`Remove ${section.title || 'section'}`"
				@click="emit('remove')"
			/>
		</div>
	</Reorder.Item>
</template>

<script lang="ts">
import type { AdrSection } from "@/api-service";

// A row being edited. `key` keeps each row's inputs attached to it while rows move.
export type EditableSection = AdrSection & { key: number };
</script>

<script setup lang="ts">
import { Reorder } from "motion-v";
import { Button, InputText, Textarea, ToggleSwitch } from "primevue";

// One section of the ADR format, as a draggable row of the page's Reorder.Group.
// Reorder.Item is this component's root, which motion-v supports from 2.15.0 (before
// that a wrapped item stopped following the pointer once the list reordered).
//
// The section is a model so its fields can be edited in place: it's the same object the
// page holds in its list, which is also the value Reorder.Group reorders.
const section = defineModel<EditableSection>("section", { required: true });

defineProps<{
	index: number;
	total: number;
	error?: string | null;
}>();

const emit = defineEmits<{
	(e: "move", offset: -1 | 1): void;
	(e: "remove"): void;
}>();
</script>
