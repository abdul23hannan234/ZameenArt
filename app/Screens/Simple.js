import React from "react";
import TemplateGallery from "./TemplateGallery";

export default function Simple({ navigation, route }) {
  return <TemplateGallery navigation={navigation} route={route} styleName="simple" />;
}
