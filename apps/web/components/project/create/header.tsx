/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useState } from "react";
import { useParams } from "next/navigation";
import { Controller, useFormContext } from "react-hook-form";
// plane imports
import { ETabIndices } from "@plane/constants";
import { useTranslation } from "@plane/i18n";
import { EmojiPicker, Logo } from "@plane/blocks/emoji-icon-picker";
import { CloseOutline } from "@makeplane/propel/icons";
// plane types
import { EFileAssetType } from "@plane/types";
import type { IProject } from "@plane/types";
// plane ui
import { getTabIndex } from "@plane/utils";
// components
import { CoverImage } from "@/components/common/cover-image";
import { ImagePickerPopover } from "@/components/core/image-picker-popover";
// services
import { FileService } from "@/services/file.service";

const fileService = new FileService();

type Props = {
  handleClose: () => void;
  isMobile?: boolean;
  handleFormOnChange?: () => void;
  isClosable?: boolean;
  handleTemplateSelect?: () => void;
  showActionButtons?: boolean;
};

function ProjectCreateHeader(props: Props) {
  const { handleClose, isMobile = false, handleFormOnChange, isClosable = true } = props;
  const { workspaceSlug } = useParams();
  const { watch, control, setValue } = useFormContext<IProject>();
  const { t } = useTranslation();
  // derived values
  const coverImage = watch("cover_image_url");

  const [isOpen, setIsOpen] = useState(false);
  const { getIndex } = getTabIndex(ETabIndices.PROJECT_CREATE, isMobile);

  const handleProjectLogoUpload = async (file: File) => {
    if (!workspaceSlug) throw new Error("Workspace is required to upload project icon.");
    const res = await fileService.uploadWorkspaceAsset(
      workspaceSlug.toString(),
      {
        entity_identifier: "",
        entity_type: EFileAssetType.PROJECT_LOGO,
      },
      file
    );
    return res.asset_url;
  };

  const hasCoverImage = Boolean(coverImage);

  return (
    <div className={`group relative h-44 w-full rounded-lg ${hasCoverImage ? "" : "border border-subtle bg-layer-1"}`}>
      {hasCoverImage && (
        <>
          <CoverImage
            src={coverImage}
            alt={t("project_cover_image_alt")}
            className="absolute top-0 left-0 h-full w-full rounded-lg"
          />
          <div className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-b from-black/30 via-transparent to-black/30" />
        </>
      )}
      {isClosable && (
        <div className="absolute top-2 right-2 p-2">
          <button type="button" aria-label={t("close")} onClick={handleClose} tabIndex={getIndex("close")}>
            <CloseOutline
              className={`h-5 w-5 ${hasCoverImage ? "text-on-color" : "text-secondary hover:text-primary"}`}
            />
          </button>
        </div>
      )}
      <div className="absolute right-2 bottom-2">
        <Controller
          name="cover_image_url"
          control={control}
          render={({ field: { value, onChange } }) => (
            <ImagePickerPopover
              label={hasCoverImage ? t("change_cover") : "Upload cover"}
              uploadOnly
              onChange={(data) => {
                onChange(data);
                handleFormOnChange?.();
              }}
              onRemove={() => {
                onChange(null);
                handleFormOnChange?.();
              }}
              value={value ?? null}
              tabIndex={getIndex("cover_image")}
            />
          )}
        />
      </div>
      <div className="absolute -bottom-[22px] left-3">
        <Controller
          name="logo_props"
          control={control}
          render={({ field: { value, onChange } }) => (
            <EmojiPicker
              iconType="material"
              isOpen={isOpen}
              handleToggle={(val: boolean) => setIsOpen(val)}
              className="flex items-center justify-center"
              buttonClassName="flex items-center justify-center"
              label={
                <span className="grid h-11 w-11 place-items-center rounded-md border border-subtle bg-layer-2">
                  <Logo logo={value} size={20} />
                </span>
              }
              onChange={(val) => {
                let logoValue = {};

                if (val?.type === "emoji")
                  logoValue = {
                    value: val.value,
                  };
                else if (val?.type === "icon" || val?.type === "image") logoValue = val.value;

                const newLogoProps = {
                  in_use: val?.type,
                  [val?.type]: logoValue,
                };
                setValue("logo_props", newLogoProps, {
                  shouldDirty: true,
                });
                onChange(newLogoProps);
                handleFormOnChange?.();
                setIsOpen(false);
              }}
              onImageUpload={workspaceSlug ? handleProjectLogoUpload : undefined}
              defaultIconColor={value?.in_use && value.in_use === "icon" ? value.icon?.color : undefined}
              defaultImageUrl={value?.in_use === "image" ? value.image?.url : undefined}
              defaultOpen={value?.in_use ?? "icon"}
            />
          )}
        />
      </div>
    </div>
  );
}

export default ProjectCreateHeader;
