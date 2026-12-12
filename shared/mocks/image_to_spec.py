"""Mock image-to-design-spec (WP3 replaces this)."""
from shared.contracts import DesignSpec, ImageRef
from shared.mocks._examples import example


class MockImageToSpec:
    """Returns the example DesignSpec, relabelled with the images and choices it was given."""

    async def describe(self, images: list[ImageRef], copy_parts: list[str]) -> DesignSpec:
        if not images:
            raise ValueError("at least one image is needed")
        spec = DesignSpec.model_validate_json(example("DesignSpec"))
        first = images[0]
        screens = [s.model_copy(update={"image_id": first.id, "name": first.screen}) for s in spec.screens]
        return DesignSpec(images=images, copy_parts=copy_parts, screens=screens, tokens=spec.tokens, notes=spec.notes)
